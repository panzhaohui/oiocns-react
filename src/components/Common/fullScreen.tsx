import React, { useState } from 'react';
import { Divider, Modal, ModalProps, Space, Typography, Button, Popover, Drawer } from 'antd';
import { QuestionCircleFilled } from '@ant-design/icons';
import { AiOutlineSave } from 'react-icons/ai';
import TypeIcon from '@/components/Common/GlobalComps/typeIcon';
import Confirm from '@/executor/open/reconfirm';
import SelectFilesItem from '@/components/DataStandard/WorkForm/Viewer/customItem/fileItem';
// import { FileItemShare } from '@/ts/base/model';
import OfficeView from '@/components/DataPreview/office/index';
import {
  shareOpenLink,
} from '@/utils/tools';
import ImageView from '@/components/DataPreview/image/index';
interface IFullModalProps extends ModalProps {
  hideMaxed?: boolean;
  fullScreen?: boolean;
  onSave?: () => void;
  onSaveAsync?: () => Promise<void>;
  onSaveModal?: () => void;
  modal?: boolean;
  icon?: React.ReactNode;
  footer?: React.ReactNode;
  slot?: React.ReactNode;
  bodyHeight?: number | string;
  isCusClsNames?: boolean;
  HelpDoc?: string[];
}
const FullScreenModal: React.FC<IFullModalProps> = (props) => {
  let arr: any[] = []
  if (props.HelpDoc && props.HelpDoc.length) {
    props.HelpDoc.forEach(item => {
      arr.push(JSON.parse(item))
    })
  }
  const content = (
    <div>
      <SelectFilesItem
        value={JSON.stringify(arr)}
        height={30}
        readOnly={true}></SelectFilesItem>
    </div>
  );
  const [fileopen, setFileopen] = useState(false);
  const showDrawer = () => {
    setFileopen(true);
  };
  const onClose = () => {
    setFileopen(false);
  };
  const [open, setOpen] = useState(false);
  const [modalState, setModalState] = useState(!props.fullScreen);
  const loadModalProps = () => {
    if (modalState)
      return {
        ...props,
        bodyStyle: {
          height: props.bodyHeight,
          padding: 6,
          margin: 2,
          maxHeight: 'calc(100vh - 80px)',
          ...props.bodyStyle,
        },
      };
    return {
      ...props,
      width: '100vw',
      style: {
        top: 0,
        height: '100vh',
        maxWidth: '100vw',
        overflow: 'hidden',
        ...props.style,
      },
      bodyStyle: {
        padding: 6,
        margin: 2,
        height: 'calc(100vh - 58px)',
        maxHeight: React.isValidElement(props.footer)
          ? 'calc(100vh - 90px)'
          : 'calc(100vh - 58px)',
        ...props.bodyStyle,
      },
    };
  };

  const readerTitle = () => {
    return (
      <div
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
        }}>
        <Space wrap split={<Divider type="vertical" />} size={2}>
          {props.icon}
          {props.title}
        </Space>
        <Space
          wrap
          split={<Divider type="vertical" />}
          size={2}
          style={{ lineHeight: '16px' }}>
          {props.slot}
          {(props.onSave || props.onSaveAsync) && !props.modal && (
            <Button
              size="small"
              type="primary"
              onClick={() => {
                setOpen(true);
              }}>
              <AiOutlineSave size={16} style={{ verticalAlign: 'middle' }} />
              <span
                style={{
                  fontSize: '12px',
                  marginLeft: '2px',
                  lineHeight: '24px',
                  verticalAlign: 'middle',
                }}>
                存储
              </span>
            </Button>
          )}
          {(props.HelpDoc && props.HelpDoc.length >= 2 &&
            <Popover
              content={content}
              title="文件预览"
            >
              <span style={{ cursor: 'pointer' }}>
                {/* <TypeIcon iconType={'help'} size={20} /> */}
                <QuestionCircleFilled size={20} />
              </span>
            </Popover>
          )}
          {(props.HelpDoc && props.HelpDoc.length == 1 &&
            <QuestionCircleFilled onMouseEnter={showDrawer} size={20} />
          )}
          {(props.HelpDoc && props.HelpDoc.length == 1 &&
            <Drawer
              title="文件预览"
              onClose={onClose}
              open={fileopen}
              width={1000}
            >
              <span
                style={{ color: '#4984E4', cursor: 'pointer' }}
                onClick={() => {
                  window.open(shareOpenLink(JSON.parse(props.HelpDoc[0]).shareLink, true));
                }}>
                点击下载
              </span>
              {(props.HelpDoc && JSON.parse(props.HelpDoc[0]).contentType != 'image/png' &&
                <OfficeView share={JSON.parse(props.HelpDoc[0])} ></OfficeView>
              )}
              {(props.HelpDoc && JSON.parse(props.HelpDoc[0]).contentType == 'image/png' &&
                <ImageView share={JSON.parse(props.HelpDoc[0])} ></ImageView>
              )}

            </Drawer>
          )}
          {props.onSave && props.modal && (
            <Typography.Link
              title={'保存'}
              style={{ fontSize: 18 }}
              onClick={() => {
                props.onSaveModal?.apply(this, []);
              }}>
              <AiOutlineSave size={20} />
            </Typography.Link>
          )}
          {!props.hideMaxed && (
            <Typography.Link
              title={modalState ? '全屏' : '居中'}
              style={{ fontSize: 18 }}
              onClick={() => {
                setModalState(!modalState);
              }}>
              {modalState ? (
                <span style={{ cursor: 'pointer' }}>
                  <TypeIcon iconType={'centerScreen'} size={20} />
                </span>
              ) : (
                <span style={{ cursor: 'pointer' }}>
                  <TypeIcon iconType={'fullScreen'} size={20} />
                </span>
              )}
            </Typography.Link>
          )}

          <Typography.Link
            title={'关闭'}
            style={{ fontSize: 18 }}
            onClick={(e) => {
              props.onCancel?.apply(this, [e]);
            }}>
            <TypeIcon iconType={'close'} size={20} />
          </Typography.Link>
        </Space>
      </div>
    );
  };

  return (
    <>
      {(props.onSave || props.onSaveAsync) && (
        <Confirm
          open={open}
          onOk={async () => {
            props.onSave && props.onSave();
            props.onSaveAsync && (await props.onSaveAsync());
            setOpen(false);
          }}
          onCancel={() => {
            setOpen(false);
          }}
        />
      )}
      <Modal
        {...loadModalProps()}
        title={readerTitle()}
        closable={false}
        className={`${props.isCusClsNames ? 'custom-modalStyle' : ''}`}
        okButtonProps={{
          style: {
            display: 'none',
          },
        }}
        cancelButtonProps={{
          style: {
            display: 'none',
          },
        }}
      />
    </>
  );
};

export default FullScreenModal;
