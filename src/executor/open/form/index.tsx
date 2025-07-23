import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import WorkForm from '@/components/DataStandard/WorkForm';
import MinLayout from '@/components/MainLayout/minLayout';
import { Theme } from '@/config/theme';
import DataAnalysisModal from '@/executor/design/dataAnalysisModal';
import GenerateThingTable from '@/executor/tools/generate/thingTable';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import useMenuUpdate from '@/hooks/useMenuUpdate';
import { command, kernel, model, schema } from '@/ts/base';
import { Controller } from '@/ts/controller';
import { IBelong, IForm } from '@/ts/core';
import { Modal, Radio, Transfer, message } from 'antd';
import { Form as FormAntd } from 'antd';
import CustomStore from 'devextreme/data/custom_store';
import React, { useState, useEffect, useRef } from 'react';
import { ImCopy, ImHistory, ImProfile, ImShuffle, ImTicket } from 'react-icons/im';
import { MdPrint, MdOutlinePrint } from 'react-icons/md';
import * as config from './config';
import ThingView from './detail';
import { HistoryFileView } from './history/file';
import { HistoryFlowView } from './history/flow';
import { formatNumber } from '@/utils';
import orgCtrl from '@/ts/controller';
import './index.less';
import { createRoot } from 'react-dom/client';
import PrintTemplate from './printTemplate';
import { WorkDocumentConfig } from '@/ts/base/model';
import { userFormatFilter } from '@/utils/tools';
import { DataGrid } from 'devextreme-react';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { DocumentTemplate, IDocumentTemplate } from '@/ts/core/thing/standard/document';
import { DocumentViewerModal } from '../document/DocumentViewerModal';
import LoadingView from '@/components/Common/Loading';
import { XPrint } from '@/ts/base/schema';

interface IProps {
  form: IForm;
  finished: () => void;
  options?: {};
  fullScreenFlag?: boolean;
}

let configData = [
  {
    itemKey: 'id',
    itemName: '资产唯一标识',
  },
  {
    itemKey: '527635710128300032',
    itemName: '资产名称',
  },
  {
    itemKey: 'belongId',
    itemName: '归属',
  },
];
let fieldData: {
  itemKey: string;
  itemName: string;
}[] = [];
interface FormattedRow {
  [key: string]: any;
}
let SelectedBrand: string = 'Das';
/** 表单查看 */
const FormView: React.FC<IProps> = ({ form, finished, options = {}, fullScreenFlag = true }) => {
  const [fields, setFields] = useState<model.FieldModel[]>([]);
  useEffect(() => {
    if (form.metadata.primaryPrints) {
      //所有的打印模板拿到后做自动更新
      form.metadata.primaryPrints.forEach((primaryPrint: any) => {
        orgCtrl.loadFindPrint(primaryPrint.id, form.spaceId).then((result) => {
          if (result) {
            if ((result as XPrint).id == primaryPrint.id) {
              primaryPrint.name = (result as XPrint).name;
              primaryPrint.table = (result as XPrint).table;
            }
          }
        });
      });
    }
  }, []);
  const editData: { rows: schema.XThing[] } = { rows: [] };
  const [loaded] = useAsyncLoad(async () => {
    setFields(await form.loadFields());
  });
  const [visibleDataAnalysisModal, setVisibleDataAnalysisModal] =
    useState<boolean>(false);
  const [showHighLight, setShowHlighLight] = useState<boolean>(false);
  const [hasRedRowRule, setHasRedRowRule] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const lock = useRef(false);
  let ref = useRef<DataGrid<schema.XThing, string>>(null);
  const removePrintIframe = () => {
    const oldIframe = document.getElementById('printedIframe');
    if (oldIframe) {
      oldIframe.remove();
    }
  };
  const FormBrower: React.FC = () => {
    const [, rootMenu, selectMenu, setSelectMenu] = useMenuUpdate(
      () => config.loadSpeciesItemMenu(form),
      new Controller(form.key),
    );
    const [center, setCenter] = useState(<></>);

    const [doc, setDoc] = useState<IDocumentTemplate | null>(null);
    const [service, setService] = useState<WorkFormService>(null!);
    const [fieldModalVisible, setFieldModalVisible] = useState(false);
    const [selectedFields, setSelectedFields] = useState(
      form.metadata?.DSRFIDFields?.length > 0
        ? form.metadata.DSRFIDFields
        : configData.map((configData) => configData.itemKey),
    );
    async function showDocumentConfig(row: schema.XThing, config: WorkDocumentConfig) {
      let data = { ...row };
      for (const field of form.fields) {
        data[field.id] = data[field.code];
        delete data[field.code];
      }

      const svc = WorkFormService.createStandalone(
        form.directory.target as IBelong,
        form.metadata,
        form.fields,
        false,
        [
          {
            before: [],
            after: [data],
            nodeId: '',
            formName: form.name,
            createTime: '',
            creator: '',
            rules: [],
            afterTempId: '',
            beforeTempId: '',
          },
        ],
      );
      svc.updatePrimaryData(form.id, data);
      setService(svc);

      const temp = config.templates[0];
      const [docMeta] = await form.directory.resource.documentColl.find([temp.id]);
      setDoc(new DocumentTemplate(docMeta, form.directory));
    }

    if (!selectMenu || !rootMenu) return <></>;

    const loadDeatil = (select: schema.XThing) => {
      if (select) {
        setCenter(
          <FullScreenModal
            open
            width={'100vw'}
            bodyHeight={'70vh'}
            title=""
            onOk={() => setCenter(<></>)}
            onCancel={() => setCenter(<></>)}
            fullScreen={fullScreenFlag}>
            <ThingView form={form} thingData={select} onBack={() => setCenter(<></>)} />
          </FullScreenModal>,
        );
      }
    };

    const loadContent = () => {
      return (
        <GenerateThingTable
          key={form.key}
          reference={ref}
          height={'100%'}
          selection={{
            mode: 'multiple',
            allowSelectAll: true,
            selectAllMode: 'page',
            showCheckBoxesMode: 'always',
          }}
          form={form.metadata}
          fields={fields}
          onSelectionChanged={(e) => {
            editData.rows = e.selectedRowsData;
          }}
          onRowDblClick={(e: any) => loadDeatil(e.data)}
          dataSource={
            new CustomStore({
              key: 'id',
              async load(loadOptions: any) {
                const redRowRule = form.parseRedRow();
                if (redRowRule) {
                  setHasRedRowRule(true);
                }
                loadOptions.filter = await userFormatFilter(loadOptions.filter, form);
                const filter = showHighLight ? redRowRule : loadOptions.filter;
                loadOptions.filter = form.parseFilter(filter);
                const classify = form.parseClassify();
                if (loadOptions.filter.length == 0 && Object.keys(classify).length == 0) {
                  return { data: [], totalCount: 0 };
                }
                loadOptions.userData = [];
                if (selectMenu.item?.value) {
                  loadOptions.userData.push(selectMenu.item.value);
                } else if (selectMenu.item?.code) {
                  loadOptions.options = loadOptions.options || {};
                  loadOptions.options.match = loadOptions.options.match || {};
                  loadOptions.options.match[selectMenu.item.code] = { _exists_: true };
                }
                loadOptions.options = loadOptions.options ? loadOptions.options : {};
                loadOptions.options.match = loadOptions.options.match
                  ? loadOptions.options.match
                  : {};
                loadOptions.options.match = { ...loadOptions.options.match, ...options };
                return await form.loadThing(loadOptions);
              },
            })
          }
          remoteOperations={true}
          summary={{
            totalItems: fields
              .filter((item) => item.options?.isSummary)
              .map((item) => {
                return {
                  column: item.code,
                  summaryType: 'sum',
                  customizeText: (info) => {
                    return '总计:' + formatNumber(info?.value?.toString() ?? 0, 2);
                  },
                };
              }),
          }}
          toolbar={{
            visible: true,
            items: [
              {
                name: 'highlightButton',
                location: 'after',
                visible: hasRedRowRule,
                widget: 'dxButton',
                options: {
                  text: showHighLight ? '显示全部' : '显示高亮',
                  onClick: () => {
                    setShowHlighLight(!showHighLight);
                  },
                },
              },
              {
                name: 'data',
                location: 'after',
                widget: 'dxButton',
                options: {
                  icon: 'chart',
                  onClick: () => {
                    setVisibleDataAnalysisModal(true);
                  },
                },
              },

              {
                name: 'print',
                location: 'after',
              },
              {
                name: 'print',
                location: 'after',
                widget: 'dxButton',
                options: {
                  icon: 'print',
                  onClick: () => {
                    if (!form.metadata.primaryPrints)
                      return message.error('请先配置打印模板');
                    if (form.metadata.primaryPrints.length === 0)
                      return message.error('请先配置打印模板');
                    if (editData.rows.length === 0)
                      return message.error('请选择需要打印的数据');
                    removePrintIframe();
                    const iframe = document.createElement('IFRAME') as HTMLIFrameElement;
                    iframe.setAttribute(
                      'style',
                      'position:fixed;width:100%;height:100%;left:0px;top:0px; z-index: 1000; background: rgba(0, 0, 0, 0); display: none;',
                    );
                    iframe.setAttribute('id', 'printedIframe');
                    iframe.onload = () => {
                      let doc = iframe.contentWindow?.document;
                      const loading = () => {
                        setTimeout(() => {
                          iframe.contentWindow?.focus();
                          iframe.contentWindow?.print();
                        }, 1000);
                        if (navigator.userAgent.indexOf('MSIE') > 0) {
                          document.body.removeChild(iframe);
                        }
                      };
                      createRoot(doc as unknown as Element | DocumentFragment).render(
                        <PrintTemplate
                          printData={form.metadata.printData}
                          print={form.metadata.primaryPrints}
                          current={editData.rows}
                          loading={loading}
                          att={form.attributes}
                        />,
                      );
                    };
                    document.body.appendChild(iframe);
                  },
                },
              },
              {
                name: 'print',
                location: 'after',
                widget: 'dxButton',
                options: {
                  icon: 'print',
                  onClick: () => {
                    if (!form.metadata.print) return message.error('请先配置打印模板');
                    if (editData.rows.length === 0)
                      return message.error('请选择需要打印的数据');
                    command.emitter(
                      'executor',
                      'printEntity',
                      form,
                      'multiple',
                      editData.rows,
                    );
                  },
                },
              },
              {
                name: 'unlock',
                location: 'after',
                widget: 'dxButton',
                options: {
                  icon: 'clear',
                  onClick: async () => {
                    const modal = Modal.confirm({
                      icon: <></>,
                      title: '强制解锁',
                      okText: '确认',
                      cancelText: '取消',
                      okButtonProps: { disabled: loading },
                      onCancel: () => {
                        modal.destroy();
                      },
                      onOk: async () => {
                        if (editData.rows.length == 0) {
                          message.error('请选择需要强制解锁的数据!');
                          return;
                        }
                        if (lock.current) {
                          message.error('正在操作，请稍后再试!');
                          return;
                        }
                        try {
                          lock.current = true;
                          ref.current?.instance.beginCustomLoading(
                            '正在强制解锁中，请稍后',
                          );
                          await form.unlock(editData.rows);
                          ref.current?.instance.refresh();
                        } finally {
                          ref.current?.instance.endCustomLoading();
                          lock.current = false;
                        }
                      },
                    });
                  },
                },
              },
              {
                name: '标签打印',
                location: 'after',
                widget: 'dxButton',
                options: {
                  text: 'RFID打印',
                  onClick: async () => {
                    if (editData.rows.length === 0) {
                      return message.error('请选择需要打印的数据');
                    }
                    // 弹出品牌选择模态框
                    Modal.confirm({
                      title: '选择打印机品牌',
                      icon: null,
                      okText: '确认',
                      cancelText: '取消',
                      content: (
                        <FormAntd layout="vertical">
                          <FormAntd.Item>
                            <Radio.Group
                              defaultValue={SelectedBrand}
                              onChange={(e) => {
                                SelectedBrand = e.target.value;
                              }}>
                              <Radio value="Das">得实</Radio>
                              <Radio value="POSTEK">博德思</Radio>
                              {/* 可继续扩展其他品牌 */}
                            </Radio.Group>
                          </FormAntd.Item>
                        </FormAntd>
                      ),
                      onOk: async () => {
                        switch (SelectedBrand) {
                          case 'Das':
                            console.log(form.fields);
                            fieldData = [];
                            if (
                              form.metadata.DSRFIDFields &&
                              form.metadata.DSRFIDFields.length > 0
                            ) {
                              for (const item of form.metadata.DSRFIDFields) {
                                let target = form.fields.find(
                                  (part) => part.propId == item,
                                );
                                if (target) {
                                  fieldData.push({
                                    itemKey: target.propId,
                                    itemName: target.name,
                                  });
                                } else {
                                  if (item == 'id') {
                                    fieldData.push({
                                      itemKey: item,
                                      itemName: '资产唯一标识',
                                    });
                                  } else if (item == 'belongId') {
                                    fieldData.push({ itemKey: item, itemName: '归属' });
                                  }
                                }
                              }
                            } else {
                              fieldData.push(...configData);
                            }
                            for (const item of form.fields) {
                              let isExists = fieldData.find(
                                (part) => part.itemKey == item.propId,
                              );
                              if (isExists) {
                                continue;
                              } else {
                                fieldData.push({
                                  itemKey: item.propId,
                                  itemName: item.name,
                                });
                              }
                            }
                            setFieldModalVisible(true); // 显示字段选择弹窗
                            break;
                          case 'POSTEK':
                            if (!form.metadata.print)
                              return message.error('请先配置打印模板');
                            command.emitter(
                              'executor',
                              'RFIDPrint',
                              form,
                              'POSTEK',
                              editData.rows,
                            );
                            // 方法二：调用博德思的打印服务
                            break;

                          default:
                            message.error('暂不支持该品牌');
                            break;
                        }
                      },
                    });
                  },
                },
              },
              {
                name: 'exportButton',
                location: 'after',
              },
              {
                name: 'columnChooserButton',
                location: 'after',
              },
              {
                name: 'searchPanel',
                location: 'after',
              },
            ],
          }}
          dataMenus={{
            items: [
              {
                key: 'createNFT',
                label: '生成存证',
                icon: <ImTicket fontSize={22} color={Theme.FocusColor} />,
                onClick: () => {
                  message.success('存证成功!');
                },
              },
              {
                key: 'copyBoard',
                label: '复制数据',
                icon: <ImCopy fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'startWork',
                label: '发起办事',
                icon: <ImShuffle fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'showHistory',
                label: '历史流程',
                icon: <ImHistory fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'filesManager',
                label: '历史附件',
                icon: <ImProfile fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'printEntity',
                label: '标签打印',
                hide: !form.metadata?.print || form.metadata?.print?.config?.hide,
                icon: <MdPrint fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'formPrint',
                label: '表单打印',
                icon: <MdOutlinePrint fontSize={22} color={Theme.FocusColor} />,
              },
              {
                key: 'formPdf',
                label: 'PDF打印',
                icon: <MdOutlinePrint fontSize={22} color={Theme.FocusColor} />,
              },
            ],
            onMenuClick(_key, _data) {
              let obj: any = {};
              const pattern = /^T\d+$/; // 定义正则表达式模式，以"T"开头，后面跟一串数字
              const iframe = document.createElement('IFRAME') as HTMLIFrameElement;
              switch (_key) {
                case 'showHistory':
                  setCenter(
                    <HistoryFlowView
                      form={form}
                      thing={_data}
                      finished={() => setCenter(<></>)}
                    />,
                  );
                  break;
                case 'filesManager':
                  setCenter(
                    <HistoryFileView
                      form={form}
                      thing={_data}
                      finished={() => setCenter(<></>)}
                    />,
                  );
                  break;
                case 'printEntity':
                  if (!form.metadata.print) return message.error('请先配置打印模板');
                  command.emitter('executor', 'printEntity', form, 'single', [_data]);
                  break;
                case 'formPrint':
                  Object.entries(_data).forEach(([_key, value]) => {
                    if (pattern.test(_key)) {
                      _key = _key.replace('T', '');
                    }
                    obj[_key] = value;
                  });
                  if (!form.metadata.primaryPrints)
                    return message.error('请先配置打印模板');
                  if (form.metadata.primaryPrints.length == 0)
                    return message.error('请先配置打印模板');
                  removePrintIframe();
                  iframe.setAttribute(
                    'style',
                    'position:fixed;width:100%;height:100%;left:0px;top:0px; z-index: 1000; background: rgba(0, 0, 0, 0); display: none;',
                  );
                  iframe.setAttribute('id', 'printedIframe');
                  iframe.onload = () => {
                    let doc = iframe.contentWindow?.document;
                    const loading = () => {
                      setTimeout(() => {
                        iframe.contentWindow?.focus();
                        iframe.contentWindow?.print();
                      }, 1000);
                      if (navigator.userAgent.indexOf('MSIE') > 0) {
                        document.body.removeChild(iframe);
                      }
                    };
                    createRoot(doc as unknown as Element | DocumentFragment).render(
                      <PrintTemplate
                        printData={form.metadata.printData}
                        print={form.metadata.primaryPrints}
                        current={[obj]}
                        loading={loading}
                        att={form.attributes}
                      />,
                    );
                  };
                  document.body.appendChild(iframe);
                  break;
                case 'formPdf':
                  if (!form.metadata.documentConfig?.templates.length) {
                    message.error('请先配置表单文档模板');
                    return;
                  }
                  showDocumentConfig(_data, form.metadata.documentConfig);
                  break;
              }
            },
          }}
        />
      );
    };
    const handleDasPrint = async () => {
      console.log(selectedFields);
      const formattedData = await Promise.all(
        editData.rows.map(async (row) => {
          console.log(row);
          const formattedRow: FormattedRow = {};
          for (const item of selectedFields) {
            const targetfield = form.fields.find((part) => part.propId == item);
            if (item === 'belongId') {
              const result = await kernel.queryEntityById({
                id: row[item],
              });
              formattedRow[item] = result.data.name;
            } else if (targetfield && targetfield.valueType == '用户型') {
              const query = await kernel.queryEntityById({
                id: row[item],
              });
              console.log(query)
              if (query.data?.name) {
                formattedRow[item] = query.data.name;
              } else {
                formattedRow[item] = row[item];
              }
            } else {
              formattedRow[item] = row[item];
            }
          }
          return formattedRow;
        }),
      );
      console.log(formattedData);
      let printFields = [];
      for (const item of selectedFields) {
        let target = form.fields.find((part) => part.propId == item);
        if (target) {
          printFields.push({ itemKey: target.propId, itemName: target.name });
          if (target.lookups && target.lookups.length > 0) {
            for (const item of formattedData) {
              let findres = target.lookups.find(
                (part) => part.value == item[target.propId],
              );
              if (findres) {
                item[target.propId] = findres.text;
              }
            }
          }
        } else {
          if (item == 'id') {
            printFields.push({ itemKey: item, itemName: '资产唯一标识' });
          } else if (item == 'belongId') {
            printFields.push({ itemKey: item, itemName: '归属' });
          }
        }
      }
      let datas = {
        printData: formattedData,
        printField: printFields,
      };
      console.log(datas);
      command.emitter('executor', 'RFIDPrint', form, 'Das', datas);
      setFieldModalVisible(false);
    };

    return (
      <React.Fragment>
        <MinLayout
          selectMenu={selectMenu}
          onSelect={(data) => {
            setSelectMenu(data);
          }}
          siderMenuData={rootMenu}>
          {loadContent()}
        </MinLayout>
        <Modal
          title="选择打印字段"
          visible={fieldModalVisible}
          width={800}
          okText="确认打印"
          cancelText="取消"
          onOk={handleDasPrint}
          onCancel={() => setFieldModalVisible(false)}>
          <p>请勾选需要打印的字段：</p>
          <button
            onClick={async () => {
              if (selectedFields.includes('id') && selectedFields.includes('belongId')) {
                form.metadata.DSRFIDFields = selectedFields;
                await form.update(form.metadata);
                message.success('保存成功');
              } else {
                message.warning('必须包含资产唯一标识，归属这两个字段');
              }
            }}>
            保存为RFID模板
          </button>
          <Transfer
            dataSource={fieldData.map((config) => ({
              key: config.itemKey,
              title: config.itemName || config.itemKey,
            }))}
            targetKeys={selectedFields}
            render={(item) => item.title}
            onChange={setSelectedFields}
            listStyle={{
              width: 350,
              height: 400,
            }}
            operations={['添加', '移除']}
            showSearch
          />
        </Modal>
        {center}
        {doc && (
          <DocumentViewerModal
            current={doc}
            service={service}
            onCancel={() => setDoc(null)}
          />
        )}
      </React.Fragment>
    );
  };

  const memoizedModalContent = React.useMemo(() => {
    return (
      <FullScreenModal
        centered
        open={true}
        fullScreen={fullScreenFlag}
        width={'80vw'}
        title={form.name}
        bodyHeight={'80vh'}
        icon={<EntityIcon entityId={form.id} />}
        destroyOnClose
        onCancel={() => finished()}>
        {loaded ? (
          form.canDesign ? (
            <FormBrower />
          ) : (
            <WorkForm form={form} />
          )
        ) : (
          <div className="loading-page">
            <LoadingView text="配置信息加载中..." />
          </div>
        )}
      </FullScreenModal>
    );
  }, [loaded]);
  return (
    <>
      {memoizedModalContent}
      {visibleDataAnalysisModal && (
        <DataAnalysisModal
          current={form}
          finished={() => setVisibleDataAnalysisModal(false)}
        />
      )}
    </>
  );
};

export default FormView;
