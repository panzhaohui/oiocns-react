import React, { ReactNode, useCallback, useReducer, useEffect } from 'react';
import { AiOutlineAppstore, AiOutlineBorder } from 'react-icons/ai';
import cls from './ReportTree.module.less';
import { NodeType } from '@/ts/base/enum';
import { schema } from '@/utils/excel';
import { Tree } from 'antd';
interface IProps<T extends schema.XReportTreeNode> {
  nodes: T[];
  onCheck?: (
    checked: React.Key[] | { checked: React.Key[]; halfChecked: React.Key[] },
    info: any,
  ) => void;
  onSelect?: (selectedKeys: React.Key[], info: any) => void;
  onExpand?: (expandedKeys: React.Key[]) => void;
  expandedKeys?: React.Key[];
  selectedKeys?: React.Key[];
  checkable?: boolean;
  renderNode?: (node: T) => ReactNode;
  loadChildren?: (parentNodeId: string) => Promise<T[]>;
}

interface TreeState<T> {
  selectedKeys: React.Key[];
  expandedKeys: React.Key[];
  treeData: T[];
}

const initialState: TreeState<schema.XReportTreeNode> = {
  selectedKeys: [],
  expandedKeys: [],
  treeData: [],
};

const treeReducer = <T extends schema.XReportTreeNode>(
  state: TreeState<T>,
  action: any,
): TreeState<T> => {
  switch (action.type) {
    case 'SET_SELECTED_KEYS':
      return { ...state, selectedKeys: action.payload };
    case 'SET_EXPANDED_KEYS':
      return { ...state, expandedKeys: action.payload };
    case 'SET_TREE_DATA':
      return { ...state, treeData: action.payload };
    default:
      return state;
  }
};

const ReportTree = <T extends schema.XReportTreeNode = schema.XReportTreeNode>(
  props: IProps<T>,
) => {
  const [state, dispatch] = useReducer(treeReducer, initialState);
  const { selectedKeys, expandedKeys, treeData } = state;
  // 更新树数据，避免树形结构被覆盖
  const updateTreeData = (nodes: T[], parentId: string, children: T[]): T[] => {
    return nodes.map((node) => {
      if (node.id === parentId) {
        return { ...node, children: children.length > 0 ? children : undefined };
      }
      if (node.children) {
        return {
          ...node,
          children: updateTreeData(node.children as T[], parentId, children),
        };
      }
      return node;
    });
  };

  // 处理加载子节点的数据
  const loadTreeData = useCallback(
    async (node: T) => {
      if (props.loadChildren) {
        const children = await props.loadChildren(node.id);
        children.forEach((child) => {
          if (child.nodeType === NodeType.Normal) {
            child.isLeaf = true;
          }
        });
        // 更新树数据
        dispatch({
          type: 'SET_TREE_DATA',
          payload: updateTreeData(treeData as T[], node.id, children),
        });
      }
    },
    [props.loadChildren, treeData],
  );

  // 渲染节点图标
  const renderNodeIcon = (node: T) => {
    switch (node.nodeType) {
      case NodeType.Normal:
        return <AiOutlineBorder title={node.nodeTypeName} className={cls.nodeIcon} />;
      case NodeType.Summary:
      case NodeType.Balance:
        return <AiOutlineAppstore title={node.nodeTypeName} className={cls.nodeIcon} />;
      default:
        return <div />;
    }
  };

  // 处理树节点的展开
  const handleExpand = useCallback(
    (keys: React.Key[]) => {
      dispatch({ type: 'SET_EXPANDED_KEYS', payload: keys });
      props?.onExpand?.(keys);
    },
    [props.onExpand],
  );

  // 处理树节点的选择
  const handleSelect = (keys: React.Key[], info: any) => {
    dispatch({ type: 'SET_SELECTED_KEYS', payload: keys });
    props?.onSelect?.(keys, info);
    const node = info.node as T;
    if (props.loadChildren && node) {
      loadTreeData(node);
    }
  };

  // 渲染树节点的标题
  const treeTitleRender = (node: T) => (
    <div className={cls['tree-title-wrapper']}>
      <div className={cls['tree-title-icon']}>{renderNodeIcon(node)}</div>
      <div className={cls['tree-title']}>{props.renderNode?.(node) ?? node.name}</div>
    </div>
  );

  // 更新树数据
  useEffect(() => {
    dispatch({ type: 'SET_TREE_DATA', payload: props.nodes });
  }, [props.nodes]);

  return (
    <Tree<T>
      fieldNames={{ title: 'name', key: 'id', children: 'children' }}
      treeData={treeData as T[]}
      titleRender={treeTitleRender}
      expandedKeys={expandedKeys}
      onExpand={handleExpand}
      selectedKeys={selectedKeys}
      onSelect={handleSelect}
      loadData={loadTreeData}
      className={cls['tree-container']}
      checkable={props.checkable ? props.checkable : false}
      onCheck={props.onCheck}
    />
  );
};

export default ReportTree;
