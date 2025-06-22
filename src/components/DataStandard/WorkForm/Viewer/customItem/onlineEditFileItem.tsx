import React, { useEffect, useState } from 'react';
import { Space, Upload, Spin, message } from 'antd';
import cls from './index.module.less';
import { FileItemShare } from '@/ts/base/model';
import { Button } from 'devextreme-react';
import { ITextBoxOptions } from 'devextreme-react/text-box';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import YozoOnlineEditProps from '@/components/DataPreview/onlineEdit/yozoEditApi';
import { OnlineEditType } from '@/components/DataPreview/onlineEdit/editApi';
import { getUuid, shareOpenLink } from '@/utils/tools';
import MarkdownEdit from '@/components/DataPreview/onlineEdit/markdownEdit';
import orgCtrl from '@/ts/controller';
import axios from 'axios';


interface OnlineEditProps extends ITextBoxOptions {
  dataId: string;
  onlineEditType: string;
  onlineEditDomain: string;
  onlineFileTemplate: string;
}

// 在线编辑
const OnlineEditFileItem: React.FC<OnlineEditProps> = (props) => {
  const [loading, setLoading] = useState(false);
  const [isOnlineEditReady, setIsOnlineEditReady] = useState<boolean>(false);
  const [zwFileVersionId, setZwFileVersionId] = useState<string>('');
  const [zwPreviewUrl, setZwPreviewUrl] = useState<string>();
  const [editFileContent, setEditFileContent] = useState<string | null>(null);
  // const [editFile, setEditFile] = useState<ISysFileInfo | null>(null);
  const [onlineEditService, setOnlineEditService] = useState<YozoOnlineEditProps>(new YozoOnlineEditProps(props.onlineEditDomain));

  // const mkSave = async (name: string, mkHtml: string, current?: ISysFileInfo | null): Promise<ISysFileInfo | undefined> => {
  //   try {
  //     let type = 'text/markdown';
  //     let content = mkHtml; 

  //     let directory = null;
  //     if(current) {
  //       directory = current.directory;
  //       await current.delete();
  //     } else {
  //       directory = orgCtrl.user.directory;
  //     }

  //     if (!directory) {
  //       throw new Error('无法获取目录信息');
  //     }
      
  //     let blob = new Blob([content], { type: type });
  //     const file = new File([blob], name);
  //     const sysFile = await directory.createFile(name, file);
      
  //     if (!sysFile) {
  //       message.error('创建markdown文件失败');
  //     }

  //     setEditFile(sysFile as ISysFileInfo);

  //     props.onValueChanged?.({
  //       value: JSON.stringify(sysFile?.shareInfo()),
  //     } as any);
  //     return sysFile;
  //   } catch (error) {
  //     console.error('保存Markdown文件失败:', error);
  //     message.error(`保存Markdown文件失败: ${error instanceof Error ? error.message : '未知错误'}`);
  //     return undefined;
  //   }
  // };

  const uploadFile = async (file: File) => {
    if (file) {
      setLoading(true);
      try {
        let formData = new FormData();
        formData.append('file', file);
        const result = await onlineEditService.onUpload(formData);
        if(result.code == 10000) {
          const fileVersionId = result.data.fileVersionId;
          const fileId = result.data.fileId;
          
          props.onValueChanged?.({
            value: JSON.stringify({
              key: fileId,
              name: file.name,
            }),
          } as any);

          const previewData =  await onlineEditService.getEditUrl({fileVersionId: fileVersionId, userName: orgCtrl.user.name});
          if(previewData.code == 10000) {
            setZwPreviewUrl(previewData.data);
            setIsOnlineEditReady(true);
            onlineEditService.saveOfficeFile({processInstId: props.dataId, fileId: fileId, fileVersionId: fileVersionId});
          }else {
            console.log("zw previewData error:" + previewData.message);
            return message.error(`正文编辑错误：${previewData.message}`);
          }
        }else {
          console.log("zw uploadData error:" + result.message);
          return message.error(`正文上传错误：${result.message}`);
        }
      } catch (error: any) {
        message.error('正文编辑失败：' + error);
      } finally {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const loadData = async () => {
      if (props.onlineEditType && props.onlineEditType == OnlineEditType.yozoKey) {
        setOnlineEditService(new YozoOnlineEditProps(props.onlineEditDomain));
        const zwFileInfo = await onlineEditService.getOfficeFile({processInstId: props.dataId});
        if(zwFileInfo.code == 10000) {
          const previewData =  await onlineEditService.getPreviewUrl({fileVersionId: zwFileInfo.data.fileVersionId, userName: orgCtrl.user.name});
          if(previewData.code == 10000) {
            setZwFileVersionId(zwFileInfo.data.fileVersionId);
            setZwPreviewUrl(previewData.data);
          }else {
            console.log("zw previewData error:" + previewData.message);
            return message.error(`正文编辑错误：${previewData.message}`);
          }
        }else {
          // 根据文件模版来生成
          if(props.onlineFileTemplate && props.onlineFileTemplate.length > 2) {
            var temps = JSON.parse(props.onlineFileTemplate);
            if (temps && Array.isArray(temps) && temps.length > 0) {
              let share = temps[0] as unknown as FileItemShare
              axios.request({
                url: `${shareOpenLink(share.shareLink)}`,
                method: 'get',
                responseType: 'blob'
            }).then((res) => {
                if (res.status === 200) {
                  let blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
                  const file = new File([blob], share.name);
                  uploadFile(file);
                }
              });
            }
          }
          console.log("zw getOfficeFile info:" + props.dataId + zwFileInfo.message);
        }
      }else if (props.onlineEditType && props.onlineEditType == OnlineEditType.markdownKey){
        setLoading(true);
        try {
          if (props.value) { 
            setEditFileContent(props.value);
          }else {
            // 如果没有文件就创建一个
            // await mkSave('zw.md', '', editFile);
            setEditFileContent('\n');
          }
        } catch (error) {
          console.error('Failed to create markdown file:', error);
          message.error('创建Markdown文件失败');
        } finally {
          setLoading(false);
        }
      }
    };
    loadData();
  }, []);

  const getEditUrl = async () => {
    const previewData =  await onlineEditService.getEditUrl({fileVersionId: zwFileVersionId, userName: orgCtrl.user.name});
    if(previewData.code == 10000) {
      setZwPreviewUrl(previewData.data);
      setIsOnlineEditReady(true);
    }else {
      console.log("zw getEditUrl error:" + previewData.message);
      return message.error(`正文编辑提示，请稍后再试：${previewData.message}`);
    }
  }
  const acceptFiles = '.doc,.docx,.xls,.xlsx,ppt,pptx';

  switch (props.onlineEditType) {
    case OnlineEditType.yozoKey:
      return (
        <div className={cls.selectFilesCard}>
          <div className={`${props.className} ${cls.selectFilesName}`}>
            <div className="dx-label">
              <span>{props.label}</span>
            </div>
          </div>
          <div className = {cls.onlineEditFileCard}>
            <Space size={8} direction="vertical" style={{ width: '100%', height: 'calc(100vh - 360px)' }}>
              <Spin spinning={loading}>
                {!zwPreviewUrl && (!props.onlineFileTemplate || props.onlineFileTemplate.length <= 2) && 
                <Upload
                  type={'drag'}
                  maxCount={1}
                  showUploadList={false}
                  accept={acceptFiles}
                  style={{ height: '100%' }}
                  customRequest={async (options) => {
                    const fileNameArr = options.file.name.split('.');
                    const uploadFileType = fileNameArr[fileNameArr.length - 1];
                    if (uploadFileType && !acceptFiles.includes(uploadFileType)) {
                      return message.error('不支持上传该文件');
                    }
                    
                    const file = options.file as File;
                    uploadFile(file);
                  }}>
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <OrgIcons type="/toolbar/cloudUpload" size={22} notAvatar />
                    <div style={{ color: '#3361EE', fontSize: 18 }}>点击或拖拽至此处上传正文</div>
                  </div>
                </Upload>
                }
                {zwPreviewUrl && !isOnlineEditReady && 
                  <Button onClick={getEditUrl}>
                    在线编辑 
                  </Button>
                }
                {zwPreviewUrl && 
                  <iframe
                    id='zwOnlineEditIframe'
                    width={'100%'}
                    height={'100%'}
                    loading="eager"
                    allow="fullscreen"
                    src={zwPreviewUrl}
                    style={{ border: 'none' }}
                  />
                }
              </Spin>
            </Space>
          </div>
        </div>
      );
    case OnlineEditType.markdownKey:
      const getHtml = (html: any) => {
        props.onValueChanged?.({
          value: html,
        } as any);
      };
      return (
        <div className={cls.selectFilesCard}>
          <div className={`${props.className} ${cls.selectFilesName}`}>
            <div className="dx-label">
              <span>{props.label}</span>
            </div>
          </div>
          <div className = {cls.onlineEditFileCard}>
            <Space size={8} direction="vertical" style={{ width: '100%', height: '100%' }}>
              <Spin spinning={loading}>
                {editFileContent && <MarkdownEdit content={editFileContent} current={orgCtrl.user.directory} getHtml={getHtml} readonly={props.readOnly}/>}
              </Spin>
            </Space>
          </div>
        </div>
      );
  }
};

export default OnlineEditFileItem;
