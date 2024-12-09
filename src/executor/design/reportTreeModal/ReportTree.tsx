import { schema } from '@/ts/base';
import { Tree } from 'antd';
import type { TreeProps } from 'antd/es/tree';
import React, { ReactNode, useState, useCallback, useEffect } from 'react';
import { AiOutlineAppstore, AiOutlineBorder } from 'react-icons/ai';
import cls from './ReportTree.module.less';
import { NodeType } from '@/ts/base/enum';

interface IProps<T extends schema.XReportTreeNode> {
  nodes: T[];
  onCheck?: TreeProps<T>['onCheck'];
  onSelect?: TreeProps<T>['onSelect'];
  onExpand?: TreeProps<T>['onExpand'];
  expandedKeys?: TreeProps['expandedKeys'];
  selectedKeys?: TreeProps['selectedKeys'];
  checkable?: TreeProps['checkable'];
  renderNode?: (node: T) => ReactNode;
  loadChildren?: (parentNodeId: string) => Promise<T[]>;
}

/*
  报表左侧树
*/
const ReportTree = <T extends schema.XReportTreeNode = schema.XReportTreeNode>(
  props: IProps<T>,
) => {
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>(props.selectedKeys ?? []);
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>(props.expandedKeys ?? []);
  const [treeData, setTreeData] = useState<T[]>(props.nodes);
  useEffect(() => {
    setTreeData(props.nodes);
  }, [props.nodes]);
  // 渲染节点的标题
  const treeTitleRender = (node: T) => {
    const treeIconRender = () => {
      switch (node.nodeType) {
        case NodeType.Normal:
          return (
            <AiOutlineBorder
              title={node.nodeTypeName}
              style={{ backgroundColor: '#DCDCDC' }}
            />
          );
        case NodeType.Summary:
        case NodeType.Balance:
          return <AiOutlineAppstore title={node.nodeTypeName}></AiOutlineAppstore>;
        default:
          return <div></div>;
      }
    };
    return (
      <div className={cls['tree-title-wrapper']}>
        <div className={cls['tree-title-icon']}>{treeIconRender()}</div>
        <div className={cls['tree-title']}>{props.renderNode?.(node) ?? node.name}</div>
      </div>
    );
  };

  const handleExpand = useCallback(
    (keys: React.Key[], { expanded, node, nativeEvent }: any) => {
      setExpandedKeys(keys);
      props?.onExpand && props.onExpand(keys, { expanded, node, nativeEvent });
    },
    [props.onExpand],
  );

  // 修改 loadTreeData 函数，确保每次点击都会重新加载数据
  const loadTreeData = useCallback(
    async (node: any) => {
      if (props.loadChildren) {
        const children = await props.loadChildren(node.id);
        children.forEach((child: T) => {
          if (child.nodeType === NodeType.Normal) {
            child.isLeaf = true;
          }
        });
        setTreeData((prevData) => {
          const updateTree = (nodes: T[]): T[] => {
            return nodes.map((n) => {
              if (n.id === node.id) {
                return { ...n, children: children.length > 0 ? children : undefined };
              }
              if (n.children) {
                return { ...n, children: updateTree(n.children) };
              }
              return n;
            });
          };
          return updateTree(prevData);
        });
      }
    },
    [props.loadChildren],
  );

  return (
    <Tree<T>
      fieldNames={{ title: 'name', key: 'id', children: 'children' }}
      treeData={treeData}
      titleRender={treeTitleRender}
      expandedKeys={expandedKeys}
      onExpand={handleExpand}
      selectedKeys={selectedKeys}
      onSelect={(keys, info) => {
        // 无论节点是否已经被选择过，都重新触发加载
        setSelectedKeys(keys);
        if (props.onSelect) {
          props.onSelect(keys, info);
        }
        const node = info.node as T;
        if (props.loadChildren && node) {
          loadTreeData(node); // 每次点击时重新加载节点的数据
        }
      }}
      onCheck={props.onCheck}
      loadData={loadTreeData}
    />
  );
};

export default ReportTree;
