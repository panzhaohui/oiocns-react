import React, { useState, useEffect } from 'react';
import orgCtrl from '@/ts/controller';
import { Card, List, Modal, Space } from 'antd';
import { EditOutlined, RightOutlined } from '@ant-design/icons';
import AccoutModal from '@/components/DataPreview/session/info/accoutModal';
import message from '@/utils/message';
import './accoutSetting.less';
import QrCode from 'qrcode.react';

const AccoutSetting: React.FC<{}> = (_props) => {
  const arr: any = [
    { id: 1, key: 'assetcloud2', title: '共享云老版本', bindInfo: {} },
    { id: 2, key: 'dingding', title: '钉钉', bindInfo: {} },
    { id: 3, key: 'qywx', title: '企业微信', bindInfo: {} },
    { id: 4, key: 'weibo', title: '微博', bindInfo: {} },
    { id: 5, key: 'weixin', title: '微信', bindInfo: {} },
  ];

  const [curItem, setCurItem] = useState<any>({});
  const [showModalType, setShowModalType] = useState<string>('');
  const [list, setList] = useState(arr);
  const cachePath = 'account.' + orgCtrl.user.cache.fullId;
  const [totpUrl, setTotpUrl] = useState<string>();

  useEffect(() => {
    orgCtrl.user.QueryOtpPrivateQrCode().then((a) => {
      setTotpUrl(a);
    });
  }, []);

  const setBindInfo = () => {
    orgCtrl.user.cacheObj.get(cachePath).then((res: any) => {
      if (res?.fullId) {
        const arr = [...list];
        arr.forEach((it) => {
          if (res[it.key]) {
            it['bindInfo'] = res[it.key];
          }
        });
        setList(arr);
      }
    });
  };

  useEffect(() => {
    setBindInfo();
  }, []);

  const onListItemClick = async (item: any) => {
    setCurItem(item);
    if (item.id === 1) {
      setShowModalType(item.key);
    } else {
      message.warn('功能开发中...');
    }
  };

  const loadTotpSetting = () => {
    if (totpUrl == undefined || totpUrl.length == 0) {
      return (
        <a
          className="passwordBtn"
          onClick={async () => {
            var success = await orgCtrl.user.DeleteOtpPrivate();
            if (success) {
              var code = await orgCtrl.user.QueryOtpPrivateQrCode();
              setTotpUrl(code);
            }
          }}>
          删除 <RightOutlined />
        </a>
      );
    } else {
      return (
        <a
          className="passwordBtn"
          onClick={async () => {
            Modal.info({
              title: '请使用App扫描该二维码',
              content: (
                <>
                  <label>
                    你可使用第三方 TOTP
                    身份验证应用扫描下方二维码。扫描成功后会生成一次性密码（ 口令
                    ）。常见的 TOTP身份验证应用有: 1Password、 Authy、Microsoft
                    Authenticator 等。 请使用 TOTP 身份验证应用扫描下方二维码:
                  </label>
                  <br />
                  <Space direction="vertical" size={32}>
                    <div style={{ textAlign: 'center' }}>
                      <QrCode
                        level="H"
                        size={250}
                        fgColor={'#204040'}
                        value={totpUrl!}
                        imageSettings={{
                          width: 60,
                          height: 60,
                          excavate: true,
                          src: '',
                        }}
                      />
                    </div>
                  </Space>
                </>
              ),
            });
          }}>
          添加
          <RightOutlined />
        </a>
      );
    }
  };

  return (
    <>
      <Card title="账号和安全">
        <div className="password">
          <div className="passwordLabel">密码</div>
          <a
            className="passwordBtn"
            onClick={() => {
              message.warn('功能开发中...');
            }}>
            <EditOutlined /> 修改密码
          </a>
        </div>
        <div className="password">
          <div className="passwordLabel">Totp密钥</div>
          {loadTotpSetting()}
        </div>
        <div className="bindTitle">绑定第三方</div>
        <List
          className="demo-loadmore-list"
          itemLayout="horizontal"
          dataSource={list}
          renderItem={(item: any) => (
            <List.Item
              actions={[
                item.bindInfo?.account ? (
                  <span
                    key="list-loadmore-edit"
                    onClick={() => {
                      onListItemClick(item);
                    }}>
                    已绑定 <RightOutlined />
                  </span>
                ) : (
                  <a
                    key="list-loadmore-edit"
                    onClick={() => {
                      onListItemClick(item);
                    }}>
                    绑定 <RightOutlined />
                  </a>
                ),
              ]}>
              {item.title}
            </List.Item>
          )}
        />
      </Card>
      {showModalType == 'assetcloud2' && (
        <AccoutModal
          info={curItem}
          onOk={(result: any) => {
            const arr = list.map((it: any) => {
              if (it.id == curItem.id) {
                it.bindInfo = result;
              }
              return { ...it };
            });
            setList(arr);
            setShowModalType('');
          }}
          onCancel={() => {
            setShowModalType('');
          }}
        />
      )}
    </>
  );
};

export default AccoutSetting;
