import React, { useState } from 'react';
import { Space, Upload, Spin, message } from 'antd';
import cls from './index.module.less';
import { Button } from 'devextreme-react';
import OrgIcons from '@/components/Common/GlobalComps/orgIcons';
import { ITextBoxOptions } from 'devextreme-react/text-box';
import { OnlineEditType } from '@/components/DataPreview/onlineEdit/editApi';
import YozoOnlineEditProps from '@/components/DataPreview/onlineEdit/yozoEditApi';
import MarkdownEdit from '@/components/DataPreview/onlineEdit/markdownEdit';
import orgCtrl from '@/ts/controller';

interface OnlineEditProps extends ITextBoxOptions {
  dataId: string;
  onlineEditType: string;
  onlineEditDomain: string;
  onlineFileTemplate: string;
  values?: string;
  onFieldChange?: (name: string, value: string) => void;
}

const OnlineEditFileItem: React.FC<OnlineEditProps> = (props) => {
  const [loading, setLoading] = useState(false);
  const [isOnlineEditReady, setIsOnlineEditReady] = useState<boolean>(false);
  const [zwPreviewUrl, setZwPreviewUrl] = useState<string>();
  const [zwFileVersionId, setZwFileVersionId] = useState<string>('');
  const [onlineEditService, setOnlineEditService] = useState<YozoOnlineEditProps>(new YozoOnlineEditProps(props.onlineEditDomain));

  switch (props.onlineEditType) {
    case OnlineEditType.markdownKey:
      const getHtml = (html: any) => {
        props.onValueChanged?.({
          value: html
        } as any);
      };
      return (
        <MarkdownEdit content={'\n'} current={orgCtrl.user.directory} getHtml={getHtml} readonly={props.readOnly}/>
      );
    case OnlineEditType.yozoKey:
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
      return (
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
                  
                  setLoading(true);
                  const file = options.file as File;
                  if (file) {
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
                            name: fileNameArr[0],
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
                }}>
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <OrgIcons type="/toolbar/cloudUpload" size={22} notAvatar />
                  <div style={{ color: '#3361EE', fontSize: 18 }}>点击或拖拽至此处上传正文</div>
                </div>
              </Upload>
              }
              {props.onlineFileTemplate && props.onlineFileTemplate.length > 2 && (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ color: '#3361EE', fontSize: 18 }}>文件模版正文编辑</div>
                </div>
              )}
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
      );
  }
};

export default OnlineEditFileItem;
