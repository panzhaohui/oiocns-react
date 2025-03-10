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
import { Button, InputNumber, Modal, Radio, Select, Spin, Table, message } from 'antd';
import {Form as FormAntd} from 'antd'; 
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
import { TableModel, WorkDocumentConfig } from '@/ts/base/model';
import { userFormatFilter } from '@/utils/tools';
import { Form } from '@/ts/core/thing/standard/form';
import { DataGrid } from 'devextreme-react';
import WorkFormService from '@/ts/scripting/core/services/WorkFormService';
import { DocumentTemplate, IDocumentTemplate } from '@/ts/core/thing/standard/document';
import { DocumentViewerModal } from '../document/DocumentViewerModal';
import LoadingView from '@/components/Common/Loading';
import { XPrint } from '@/ts/base/schema';

interface IProps {
  form: IForm;
  finished: () => void;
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
    itemKey: '527635600648577024',
    itemName: '数量/面积',
  },
  {
    itemKey: 'belongId',
    itemName: '归属',
  },
  {
    itemKey: '538358614394548224',
    itemName: '使用人',
  },
  {
    itemKey: '527635715408928768',
    itemName: '资产原值',
  },
];
interface FormattedRow {
  [key: string]: any;
}
let port;
let addNumber = 0;
let writeFailed = false;
let printForm = {
  RFIDErweima: {
    dXPos: 0,
    dYPos: 10,
    QrSize: 25,
  },
  RFIDText: {
    dXPos: 26,
    dYPos: 10,
    size: 14,
    unitXPos: 15,
    unitYPos: 31,
  },
};
// 得实打印
// 启动打印服务
const getDSInitService = (selectionList, res, printform) => {
  window.DSInitService();
  window.web_Wait(1000, () => {
    if (!res) {
      message.warn('请联系对接方，获取相应文件');
    } else {
      test1(selectionList);
    }
  });
};
// 查询打印机编码
const test1 = (selectionList) => {
  window.web_DSEnumPrinter(callBackFun);
  function callBackFun(retVal) {
    if (retVal.RtnVal == null) return;
    if (retVal.RtnCode == 0) {
      console.log('成功枚举' + retVal.RtnVal.length + '台打印机！');
      for (let i in retVal.RtnVal) {
        var ii = i + 1;
        console.log('第' + ii + '台打印机：' + retVal.RtnVal[i]);
        var index = retVal.RtnVal[i].indexOf('@');
        port = retVal.RtnVal[i].substring(index + 1);
        break;
      }
      test2(selectionList);
    } else {
      console.log('未连接打印机');
    }
  }
};
// 打开打印机
const test2 = (selectionList) => {
  var printerName = port;
  window.web_DSOpenPrinter(printerName, callBackFun);

  function callBackFun(retVal) {
    console.log('打开打印机：' + retVal.RtnVal);
    GetPrintStatus(selectionList);
  }
};
// 获取打印机状态
const GetPrintStatus = (selectionList) => {
  window.web_DSGetStarPrint(callBackFun);

  function callBackFun(retVal) {
    printData(selectionList);
  }
};
// 写字符EPC
const ZFEPC = async (code) => {
  let ncode = BigInt(code).toString(16).toUpperCase().padStart(24, '0');
  console.log(ncode);
  window.web_DAS_RFIDTag_Write_EPCIDA(ncode, callBackFun);
  function callBackFun(retVal) {
    console.log(retVal);
    if (retVal.RtnVal == 1) {
      writeFailed = false;
      console.log('EPC写入成功,点击打印');
    } else {
      writeFailed = true;
      console.log('EPC写入失败');
    }
  }
};
const printData = async (selectionList) => {
  console.log(selectionList, '====');
  for (let i = 0; i < selectionList.length; i++) {
    for (let x = 0; x < 1; x++) {
      addNumber = 0;
      await ZFEPC(selectionList[i].id);
      window.web_DSPrintQrCodeForLibrary(
        2,
        30,
        printForm.RFIDErweima.dXPos,
        printForm.RFIDErweima.dYPos,
        printForm.RFIDErweima.QrSize,
        2,
        false,
        15,
        selectionList[i].id,
      );
      window.web_DSPrintQrCodeForLibrary(
        0,
        30,
        printForm.RFIDErweima.dXPos,
        printForm.RFIDErweima.dYPos,
        printForm.RFIDErweima.QrSize,
        2,
        false,
        15,
        selectionList[i].id,
      );
      window.web_DSZPLSetFont('宋体');
      let len: number = selectionList[i].belongId.length;
      if (len < 6) {
        window.web_DSZPLPrintText(
          0,
          30,
          printForm.RFIDText.unitXPos,
          printForm.RFIDText.unitYPos,
          false,
          printForm.RFIDText.size,
          selectionList[i].belongId,
        );
      } else {
        for (let z = 0; z < Math.ceil((len / 6).toFixed(1) as any as number); z++) {
          let name = selectionList[i].belongId.substring(0 + z * 6, 6 + z * 6);
          window.web_DSZPLPrintText(
            0,
            30,
            printForm.RFIDErweima.dXPos,
            printForm.RFIDErweima.dYPos + printForm.RFIDErweima.QrSize + z * 5,
            false,
            printForm.RFIDText.size,
            name,
          );
        }
      }
      if (writeFailed) {
        window.web_DSZPLPrintText(0, 6, 26, 10, false, 14, '打印错误,数据写入失败');
      } else {
        for (let j = 0; j < configData.length; j++) {
          let itemKey = configData[j].itemKey;
          let itemName = configData[j].itemName;
          let value = selectionList[i][configData[j].itemKey];
          // 根据不同的 itemKey 处理打印内容
          window.web_DSZPLPrintText(
            0,
            30,
            printForm.RFIDText.dXPos,
            printForm.RFIDText.dYPos + j * 5,
            false,
            printForm.RFIDText.size,
            itemName + ':' + value,
          );
        }
        window.web_DSPrintQrCodeForLibrary(
          3,
          30,
          printForm.RFIDErweima.dXPos,
          printForm.RFIDErweima.dYPos,
          printForm.RFIDErweima.QrSize,
          2,
          false,
          15,
          selectionList[i].id,
        );
      }
    }
  }
};

/** 表单查看 */
const FormView: React.FC<IProps> = ({ form, finished }) => {
  let dsChoose: string = 'yes';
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
    form.loadContent();
    await form.load();
    const metaForm: IForm = new Form(form.metadata, form.directory);
    setFields(await metaForm.loadFields());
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
            onCancel={() => setCenter(<></>)}>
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
                  text: '得实RFID',
                  onClick: async () => {
                    console.log('得实开始打印');
                    const modal = Modal.confirm({
                      icon: <></>,
                      title: '得实RFID标签打印',
                      okText: '确认',
                      cancelText: '取消',
                      okButtonProps: { disabled: loading },
                      onCancel: () => {
                        modal.destroy();
                      },
                      onOk: async () => {
                        if (editData.rows.length == 0) {
                          message.error('请选择需要打印标签的卡片!');
                          return;
                        } else {
                          const formattedData = await Promise.all(
                            editData.rows.map(async (row) => {
                              const formattedRow: FormattedRow = {};
                              for (const config of configData) {
                                if (config.itemKey === 'belongId') {
                                  const result = await kernel.queryEntityById({
                                    id: row[config.itemKey],
                                  });
                                  formattedRow[config.itemKey] = result.data.name;
                                } else {
                                  formattedRow[config.itemKey] = row[config.itemKey];
                                }
                              }
                              return formattedRow;
                            }),
                          );
                          console.log(formattedData);
                          getDSInitService(formattedData, dsChoose, printForm);
                        }
                      },
                      content: (
                        <div>
                          <Radio.Group
                            defaultValue="yes"
                            onChange={(e) => {
                              const value = e.target.value;
                              console.log(`用户选择: ${value}`);
                              dsChoose = value;
                            }}>
                            <Radio value="yes">已安装得实打印助手并启动</Radio>
                            <Radio value="no">未安装得实打印助手并启动</Radio>
                          </Radio.Group>
                          <FormAntd layout="vertical">
                            <FormAntd.Item label="二维码横坐标">
                              <InputNumber
                                defaultValue={0}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDErweima.dXPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="二维码纵坐标">
                              <InputNumber
                                defaultValue={10}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDErweima.dYPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="二维码大小">
                              <InputNumber
                                defaultValue={25}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDErweima.QrSize = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="文本横坐标">
                              <InputNumber
                                defaultValue={26}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDText.dXPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="文本纵坐标">
                              <InputNumber
                                defaultValue={10}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDText.dYPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="文字大小">
                              <InputNumber
                                defaultValue={14}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDText.size = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="单位名称横坐标">
                              <InputNumber
                                defaultValue={15}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDText.unitXPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                            <FormAntd.Item label="单位名称纵坐标">
                              <InputNumber
                                defaultValue={31}
                                onChange={(e) => {
                                  const value = e;
                                  if (value) {
                                    printForm.RFIDText.unitYPos = value;
                                  }
                                }}
                              />
                            </FormAntd.Item>
                          </FormAntd>
                        </div>
                      ),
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
        fullScreen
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
