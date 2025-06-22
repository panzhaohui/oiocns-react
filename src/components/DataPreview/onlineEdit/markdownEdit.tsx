import React, { useState, useEffect } from 'react';
import { Spin, Tooltip} from 'antd';
import { useReactToPrint } from 'react-to-print';
import gfm from '@bytemd/plugin-gfm';
import { Editor, Viewer } from '@bytemd/react';
import breaks from '@bytemd/plugin-breaks';
import gemoji from '@bytemd/plugin-gemoji';
import highlight from '@bytemd/plugin-highlight';
import math from '@bytemd/plugin-math-ssr';
import medium from '@bytemd/plugin-medium-zoom';
import mermaid from '@bytemd/plugin-mermaid';
import frontmatter from '@bytemd/plugin-frontmatter';
import zhHans from 'bytemd/locales/zh_Hans.json';
import { ContainerOutlined,PictureOutlined } from '@ant-design/icons';
import 'bytemd/dist/index.min.css';
import 'highlight.js/styles/vs.css';
import './index.less';
import OpenFileDialog from '@/components/OpenFileDialog';
import { IDirectory } from '@/ts/core';
interface IProps {
  current: IDirectory;
  content: string;
  readonly: boolean | undefined;
  getHtml: (html: any) => void;
}

const PrintButtonPlugin = () => {
  const handlePrint = useReactToPrint({
    content: () => document.querySelector('.markdown-body') as HTMLElement,
  });
  return (
    <Tooltip placement="top" title={'打印'} arrowPointAtCenter>
      <ContainerOutlined
        onClick={handlePrint}
        style={{
          position: 'absolute',
          right: '230px',
          top: '6px',
          width: '24px',
          height: '24px',
        }}
      />
    </Tooltip>
  );
};
const PrintButtonPluginaa = (props:any) => {
  return (
    <Tooltip placement="top" title={'获取本地图片'} arrowPointAtCenter>
      <PictureOutlined
        onClick={props.onclick}
        style={{
          position: 'absolute',
          right: '266px',
          top: '6px',
          width: '24px',
          height: '24px',
        }}
      />
    </Tooltip>
  );
};


const plugins = [
  gfm({
    locale: {
      strike: '删除线',
      strikeText: '文本',
      task: '任务列表',
      taskText: '待办事项',
      table: '表格',
      tableHeading: '标题',
    },
  }),
  gemoji(),
  highlight(),
  medium(),
  mermaid({
    locale: {
      class: '类图',
      er: '关系图',
      flowchart: '流程图',
      gantt: '甘特图',
      mermaid: 'Mermaid图表',
      mindmap: '思维导图',
      pie: '饼状图',
      sequence: '时序图',
      state: '状态图',
      timeline: '时间轴',
      uj: '旅程图',
    },
  }),
  math({
    locale: {
      inline: '行内公式',
      inlineText: '公式',
      block: '块级公式',
      blockText: '公式',
    },
  }),
  breaks(),
  frontmatter(),
];
const MarkdownEdit: React.FC<IProps> = ({ content, getHtml, current, readonly }) => {
  const [loaded, setLoaded] = useState(false);
  const [html, setHtml] = useState('');
  const [uploadmodal, setuploadmodal] = useState(false)

  useEffect(() => {
    getHtml(html);
  }, [html]);
 
  useEffect(() => {
    setLoaded(false);
    if(content) {
      setHtml(content);
    }
    setLoaded(true);
  }, [content]);
  
  if (!loaded) {
    return (
      <Spin
        tip="加载中,请稍后..."
        size="large"
        style={{ marginTop: 'calc(50vh - 50px)', marginLeft: '50vw' }}></Spin>
    );
  }
  const uploadImages = async(files:any) => {
    const res= await current.createFile(files[0].name, files[0]);
    setHtml(html+`<img src='${window.location.origin+res?.filedata.shareLink}' ></img>`)
  }
  const getlocalImages=()=>{
    setuploadmodal(true)
  }
  return (
    <>
      <div style={{ border: '1px solid #ccc', zIndex: 100 }}>
        {!readonly && (
          <div style={{ height:'100%' }}>
          <PrintButtonPlugin />
          <PrintButtonPluginaa onclick={getlocalImages} />
          {uploadmodal && (
            <OpenFileDialog
              multiple
              title={`选择图片`}
              accepts={['图片']}
              rootKey={''}
              onCancel={() => setuploadmodal(false)}
              onOk={(files: any) => {
                setHtml(html+`<img src='${window.location.origin+'/'+files[0]._metadata.id}' ></img>`)
                setuploadmodal(false)
              }}
            />)}
          <Editor
            uploadImages={uploadImages}
            value={html}
            locale={zhHans}
            plugins={plugins}
            onChange={(v) => {
              setHtml(v);
            }}
          />
          </div>
        )}
        {readonly && (
          <div id="preview-content">
            <Viewer value={html} />
          </div>
        )}
      </div>
    </>
  );
};

export default MarkdownEdit;
