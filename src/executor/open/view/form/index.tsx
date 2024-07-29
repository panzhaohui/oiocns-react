import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import FullScreenModal from '@/components/Common/fullScreen';
import { Theme } from '@/config/theme';
import GenerateThingTable from '@/executor/tools/generate/thingTable';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { command, model, schema } from '@/ts/base';
import { IDirectory, TargetType } from '@/ts/core';
import { Spin, message, Layout, Empty } from 'antd';
import CustomStore from 'devextreme/data/custom_store';
import React, { useRef, useState, createRef, useEffect, useCallback } from 'react';
import { ImCopy, ImHistory, ImProfile, ImShuffle, ImTicket } from 'react-icons/im';
import { MdPrint, MdOutlinePrint } from 'react-icons/md';
import { formatNumber } from '@/utils';
import { DataGrid, TreeView } from 'devextreme-react';
import { IForm } from '@/ts/core';
import { Form } from '@/ts/core/thing/standard/form';
import Sider from 'antd/lib/layout/Sider';
import { TreeViewTypes } from 'devextreme-react/cjs/tree-view';
import { HistoryFlowView } from '../../form/history/flow';
import { HistoryFileView } from '../../form/history/file';
import ThingView from '../../form/detail';
import InnerTree from './innerTree';
import '../../form/index.less';
import { deptItemType } from './treeDataUtils';
import orgCtrl from '@/ts/controller';
import { TableModel } from '@/ts/base/model';
import { createRoot } from 'react-dom/client';
import PrintTemplate from '../../form/printTemplate';
import { ReportTree } from '@/ts/core/thing/standard/reporttree';
import _ from 'lodash';
interface IProps {
  form: schema.XForm;
  directory: IDirectory;
  finished: () => void;
}

/** 表单查看--字典项过多 */
const DictFormView: React.FC<IProps> = ({ form, directory, finished }) => {
  useEffect(() => {
    if (form.primaryPrints) {
      //所有的打印模板拿到后做自动更新
      orgCtrl.loadPrint().then((result) => {
        result.forEach((item) => {
          form.primaryPrints.forEach(
            (primaryPrint: { id: string; name: string; table: TableModel[] }) => {
              if (item.id == primaryPrint.id) {
                primaryPrint.name = item.name;
                primaryPrint.table = item.table;
              }
            },
          );
        });
      });
    }
  }, []);
  const removePrintIframe = () => {
    const oldIframe = document.getElementById('printedIframe');
    if (oldIframe) {
      oldIframe.remove();
    }
  };
  const isGroup = directory.target.typeName === TargetType.Group;
  const [fields, setFields] = useState<model.FieldModel[]>([]);
  const metaForm: IForm = new Form(form, directory);
  const [loaded] = useAsyncLoad(async () => {
    setFields(await metaForm.loadFields());
  });
  const [select, setSelcet] = useState();
  const editData: { rows: schema.XThing[] } = { rows: [] };
  let ref = useRef<DataGrid<schema.XThing, string>>(null);
  const treeViewRef = createRef<TreeView<any>>();
  metaForm.fields = fields;
  const FormBrower: React.FC = () => {
    const searchType =
      form.cmdType == 'openMember' && form.options?.organizationTree ? 'tree' : 'members';
    const [treeData, setTreeData] = useState<any>([]);
    const [selectMenu, setSelcetMenu] = useState<any[]>([]);
    const [treeMatchs, setTreeMatchs] = useState<Record<string, any>>({});
    if (
      directory.spaceId !== directory.target.belongId &&
      form?.options?.allowMemberView !== true
    ) {
      return (
        <Empty
          image="https://gw.alipayobjects.com/zos/antfincdn/ZHrcdLPrvN/empty.svg"
          imageStyle={{
            height: 300,
          }}
          description="该视图暂不支持非管理员查看"
        />
      );
    }
    const loadSpeciesItemMenu = () => {
      const speciesFields = fields.filter((i) => i.options?.species);
      const result: any[] = [];
      for (const filed of speciesFields) {
        const newFiled = filed;
        result.push({
          key: filed.id,
          item: newFiled,
          label: filed.name,
          hasItems: true,
          rootCode: filed.code,
          typeName: filed.valueType,
          children: [],
        });
      }
      return result;
    };
    const treeItemMenu = async () => {
      let rootCode: string = '';
      const loopData = (arr: any[]): any[] => {
        return arr.map((item: any) => {
          item.value = item.targetId;
          return {
            key: item.id,
            label: item.name,
            rootCode,
            hasItems: item.children.length > 0,
            typeName: '组织树',
            children: loopData(item.children),
            value: item.targetId,
            item: item,
          };
        });
      };
      let result = [];
      if (searchType === 'tree' && form.options.organizationTree) {
        const res = await directory.resource.reportTreeColl.find([
          form.options.organizationTree,
        ]);
        if (Array.isArray(res) && res.length > 0) {
          const _field = res[0];
          const tree = new ReportTree(_field, directory);
          let nodes = _.cloneDeep(await tree.loadNodes(true));
          const root = nodes.find((n) => n.id == _field.rootNodeId);
          if (!root) {
            return [];
          }
          rootCode = root.code;
          let subTree = await tree.loadSubTree(root);
          result = loopData(subTree);
        }
      }
      return result;
    };

    useEffect(() => {
      const result = loadSpeciesItemMenu();
      setTreeData(result);
      setSelcetMenu([]);
    }, []);

    const [center, setCenter] = useState(<></>);
    if (!selectMenu.length && !treeData) return <></>;

    const loadDeatil = () => {
      if (select) {
        return (
          <ThingView
            form={metaForm}
            thingData={select}
            onBack={() => setSelcet(undefined)}
          />
        );
      }
    };
    const defaultMatchObject = useCallback(() => {
      let matchObj: Record<string, any> = {
        isDeleted: false,
      };
      if (isGroup) {
        matchObj['belongId'] = directory.target.belongId;
      }
      return matchObj;
    }, [directory.target.typeName]);

    const loadContent = () => {
      const createCustomStore = () => {
        return new CustomStore({
          key: 'id',
          async load(loadOptions: any) {
            loadOptions.filter = metaForm.parseFilter(loadOptions.filter);
            loadOptions.options = loadOptions.options || { match: {} };

            const classify = metaForm.parseClassify();
            if (loadOptions.filter.length === 0 && Object.keys(classify).length === 0) {
              return { data: [], totalCount: 0 };
            }

            loadOptions.userData = [];

            if (selectMenu.length > 0) {
              handleSelectMenu(loadOptions);
            }

            if (searchType === 'members') {
              handleMembersSearch(loadOptions);
            }

            // 拦截不携带单位标识的请求
            if (
              isGroup &&
              searchType === 'members' &&
              !JSON.stringify(loadOptions).includes('belongId')
            ) {
              console.error('未携带单位标识');
              return { data: [], totalCount: 0 };
            }
            return await metaForm.loadThing(loadOptions);
          },
        });
      };

      const handleSelectMenu = (loadOptions: any) => {
        selectMenu.forEach((sel) => {
          const item = sel.itemData?.item;
          if (!item) return;

          if (item.value && ['分类项', '分类型'].includes(item.typeName)) {
            loadOptions.userData.push(item.value);
          } else if (searchType === 'tree' && sel.itemData?.typeName === '组织树') {
            loadOptions.belongId = directory.target.belongId;
            loadOptions.extraReations = item.targetId;
          } else if (item.code) {
            loadOptions.options.match[item.code] = { _exists_: true };
          }
        });
      };

      const handleMembersSearch = (loadOptions: any) => {
        loadOptions.options.match = Object.assign(
          loadOptions.options.match,
          defaultMatchObject(),
          treeMatchs,
        );
      };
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
          form={metaForm.metadata}
          fields={metaForm.fields}
          onSelectionChanged={(e) => {
            editData.rows = e.selectedRowsData;
          }}
          onRowDblClick={(e: any) => setSelcet(e.data)}
          dataSource={createCustomStore()}
          remoteOperations={true}
          summary={{
            totalItems: metaForm.fields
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
                name: 'title',
                location: 'before',
                html:
                  selectMenu.length > 0
                    ? `<span style="font-size: 16px;margin-left:20px"> 当前条件(${selectMenu.length}) </span> `
                    : '',
              },
              {
                name: 'print',
                location: 'after',
                widget: 'dxButton',
                options: {
                  icon: 'print',
                  onClick: () => {
                    if (!metaForm.metadata.primaryPrints)
                      return message.error('请先配置打印模板');
                    if (metaForm.metadata.primaryPrints.length === 0)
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
                          printData={metaForm.metadata.printData}
                          print={metaForm.metadata.primaryPrints}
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
                    if (!metaForm.metadata.print)
                      return message.error('请先配置打印模板');
                    if (editData.rows.length === 0)
                      return message.error('请选择需要打印的数据');
                    command.emitter(
                      'executor',
                      'printEntity',
                      metaForm,
                      'multiple',
                      editData.rows,
                    );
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
            ],
            onMenuClick(_key, _data) {
              let obj: any = {};
              const pattern = /^T\d+$/; // 定义正则表达式模式，以"T"开头，后面跟一串数字
              const iframe = document.createElement('IFRAME') as HTMLIFrameElement;
              switch (_key) {
                case 'showHistory':
                  setCenter(
                    <HistoryFlowView
                      form={metaForm}
                      thing={_data}
                      finished={() => setCenter(<></>)}
                    />,
                  );
                  break;
                case 'filesManager':
                  setCenter(
                    <HistoryFileView
                      form={metaForm}
                      thing={_data}
                      finished={() => setCenter(<></>)}
                    />,
                  );
                  break;
                case 'printEntity':
                  if (!metaForm.metadata.print) return message.error('请先配置打印模板');
                  command.emitter('executor', 'printEntity', metaForm, 'single', [_data]);
                  break;
                case 'formPrint':
                  Object.entries(_data).forEach(([_key, value]) => {
                    if (pattern.test(_key)) {
                      _key = _key.replace('T', '');
                    }
                    obj[_key] = value;
                  });
                  if (!metaForm.metadata.primaryPrints)
                    return message.error('请先配置打印模板');
                  if (metaForm.metadata.primaryPrints.length == 0)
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
                        printData={metaForm.metadata.printData}
                        print={metaForm.metadata.primaryPrints}
                        current={[obj]}
                        loading={loading}
                      />,
                    );
                  };
                  document.body.appendChild(iframe);
                  break;
              }
            },
          }}
        />
      );
    };

    const customTreeView = () => {
      const getItem = async (node: TreeViewTypes.Node, fileds: any) => {
        const arr = fileds.map((filed: any) => {
          return filed.id;
        });
        const children = await metaForm.loadItemsByParentId(
          [node.itemData?.item.speciesId],
          arr,
        );
        return children;
      };

      const getSpeciesChildren = async (node: TreeViewTypes.Node) => {
        let result: any[] = [],
          children: any[] = [],
          items: any[] = [];
        if (node.parent) {
          children = await metaForm.loadItemsByParentId(
            [node.itemData?.item.speciesId],
            [node.key],
          );
          items = await getItem(node, children);
        } else {
          children = await metaForm.loadItemsByParentId(
            [node.itemData?.item.speciesId],
            [undefined],
          );
          items = await getItem(node, children);
        }
        for (const filed of children) {
          let arr: any[] = [];
          items.forEach((item: any) => {
            if (item.parentId === filed.id) {
              const newFiled: any = item;
              newFiled.value = 'S' + newFiled.id;
              arr.push({
                key: item.id,
                item: newFiled,
                label: item.name,
                parentId: item.parentId,
                hasItems: false,
                rootCode: item.code,
                typeName: '分类型',
                children: [],
              });
            }
          });
          const newFiled = filed;
          newFiled.value = 'S' + newFiled.id;
          result.push({
            key: filed.id,
            item: newFiled,
            label: filed.name,
            parentId: node.key,
            rootCode: node.itemData?.rootCode,
            hasItems: arr.length > 0 ? true : false,
            typeName: '分类型',
            children: arr,
          });
        }
        return result;
      };

      const getOrganizationChildren = async (node: TreeViewTypes.Node) => {
        const loopData = (arr: any[], pid?: string): any[] => {
          return arr.map((item: any) => {
            return {
              key: item.id,
              label: item.name,
              parentId: pid,
              rootCode: node.itemData?.rootCode,
              hasItems: item.children.length > 0,
              typeName: '组织树',
              value: item.targetId,
              children: loopData(item.children, item.id),
              item: item,
            };
          });
        };

        if (node.itemData?.item) {
          if (node.itemData.children) {
            return node.itemData.children.map((v: { [x: string]: any }) => {
              v['parentId'] = node.key;
              return v;
            });
          }
          const tree = new ReportTree(node.itemData.item, directory);
          let nodes = _.cloneDeep(await tree.loadNodes(true));
          const root = nodes.find((n) => n.id == node.itemData?.item.rootNodeId);
          if (!root) {
            return [];
          }
          let subTree = await tree.loadSubTree(root);
          return loopData(subTree);
        }

        return [];
      };

      const createChildren = async (node: TreeViewTypes.Node) => {
        let result: any[] = [];
        if (node) {
          switch (node.itemData!.typeName) {
            case '组织树':
              result = await getOrganizationChildren(node);
              break;
            case '分类型':
            case '分类项':
              result = await getSpeciesChildren(node);
              break;
            default:
              console.log('暂不支持类型：', node);
              result = [];
              break;
          }
        } else {
          result = [...(await treeItemMenu()), ...loadSpeciesItemMenu()];
        }
        return result;
      };

      return (
        <div style={{ height: 'calc(100vh - 150px)', overflow: 'auto' }}>
          <TreeView
            ref={treeViewRef}
            dataStructure="plain"
            dataSource={treeData}
            expandNodesRecursive={false}
            createChildren={createChildren}
            keyExpr="id"
            parentIdExpr="parentId"
            selectionMode="multiple"
            selectNodesRecursive={false}
            displayExpr="label"
            selectByClick={true}
            searchEnabled
            onItemSelectionChanged={(e) => {
              const currentItem = e.node;
              const allSelecteds = e.component.getSelectedNodes();
              if (currentItem?.selected) {
                const oldSelectKey = allSelecteds.find(
                  (v) =>
                    v.itemData?.rootCode === currentItem?.itemData?.rootCode &&
                    v.itemData?.key !== currentItem?.itemData?.key,
                );
                oldSelectKey &&
                  treeViewRef.current?.instance.unselectItem(oldSelectKey.itemData);
              }
              setSelcetMenu(allSelecteds.filter((v) => v.selected));
            }}
          />
        </div>
      );
    };
    const creatFilterMatchs = (items: deptItemType[]) => {
      const viewDataRange: any = form.options?.viewDataRange || { company: 'belongId' };
      const result: any[] = [];
      const filterData: Record<string, any> = {};
      items.forEach((item) => {
        let filterKey: string = '';
        switch (item.typeName) {
          case TargetType.Person:
            filterKey = viewDataRange['person'];
            break;
          case TargetType.Company:
            filterKey = viewDataRange['company'] ?? 'belongId';
            break;
          case TargetType.Department:
          default:
            filterKey = viewDataRange['department'];
            break;
        }

        if (filterKey) {
          filterData[filterKey] ??= [];
          filterData[filterKey].push(item.id);
        }
      });
      for (const [key, value] of Object.entries(filterData)) {
        const isStartWithEn = /^[A-Za-z]/.test(key as string);
        result.push({ [isStartWithEn ? key : `T${key}`]: { _in_: value } });
      }
      if (isGroup) {
        setTreeMatchs(result[0]);
      } else {
        setTreeMatchs(result.length > 0 ? { _or_: result } : {});
      }
    };

    return (
      <React.Fragment>
        {select ? (
          <>{loadDeatil()}</>
        ) : (
          <Layout className={'main_layout'}>
            <Layout className={'body'}>
              <Sider className={'sider'} width={250}>
                {searchType === 'members' && (
                  <InnerTree
                    target={directory.target}
                    onSelectChanged={creatFilterMatchs}
                  />
                )}
                <div className={'container'} id="templateMenu">
                  {customTreeView()}
                </div>
              </Sider>
              <div className={'content'}>{loadContent()}</div>
            </Layout>
          </Layout>
        )}
        {center}
      </React.Fragment>
    );
  };
  return (
    <FullScreenModal
      centered
      open={true}
      fullScreen
      width={'80vw'}
      title={metaForm.name}
      bodyHeight={'80vh'}
      icon={<EntityIcon entityId={metaForm.id} />}
      destroyOnClose
      onCancel={() => finished()}>
      {loaded ? (
        <FormBrower />
      ) : (
        <Spin tip={'配置信息加载中...'}>
          <div style={{ width: '100%', height: '100%' }}></div>
        </Spin>
      )}
    </FullScreenModal>
  );
};

export default DictFormView;
