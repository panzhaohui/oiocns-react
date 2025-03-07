import React, { useState, useEffect } from 'react';
import { WithCommonProps, defineElement } from '../../defineElement';
import cls from './index.module.less';
import Cloud from '/img/cloud.jpg';
import { Input, Select } from 'antd';
import orgCtrl from '@/ts/controller';
import AccoutModal from '@/components/DataPreview/session/info/accoutModal';
import axios from 'axios';

interface IIframe {
  url: string;
  system: any;
  apiConnectionUrl: string;
  isNeedAccount: boolean;
  filterFun: string;
  info: any;
  iframeId: string;
  onBindInfo: Function;
  getGroupId: boolean;
  getBelongId: boolean;
  getToken: boolean;
  groupId?: string;
  belongId?: string;
}

const Design: React.FC<WithCommonProps<IIframe>> = (props) => {
  const [url, setUrl] = useState(props.url);
  const [system, setSystem] = useState(props.system ?? { value: '' });

  return (
    <>
      <IframeContent
        {...props}
        url={url}
        isNeedAccount={props.isNeedAccount}
        info={props.info}
        onBindInfo={(info: any) => {
          props.onBindInfo(info);
        }}
      />
      {/* <iframe className={cls.iframe} loading="eager" src={resetUrl(props.info, url)} /> */}
      <Input
        style={{ width: 200, position: 'absolute', left: 10, bottom: 10 }}
        value={url}
        placeholder="输入外部地址"
        onChange={(e) => {
          props.props.url = e.target.value;
          setUrl(e.target.value);
        }}
      />
      <Select
        style={{ width: 160, position: 'absolute', left: 220, bottom: 10 }}
        allowClear={true}
        placeholder="请选择系统(选填)"
        value={system && system.value ? system.value : null}
        options={[{ value: 'assetcloud2', label: '共享云老版本' }]}
        onChange={(e, obj) => {
          props.props.system = obj;
          setSystem(obj);
        }}
        onClear={() => {
          props.props.system = {};
          setSystem({});
        }}
      />
    </>
  );
};

const IframeContent: React.FC<WithCommonProps<IIframe>> = (props) => {
  const [showAccountType, setShowAccountType] = useState<string>('');
  const [realUrl, setRealUrl] = useState<string | undefined>(undefined);
  const _key = new Date().getTime();

  const parseRule = (rule: string, data: any) => {
    const keys = rule.split('.');
    let result = data;
    for (const key of keys) {
      if (result && key in result) {
        result = result[key];
      } else {
        return undefined;
      }
    }
    return result;
  };

  useEffect(() => {
    if (!props.apiConnectionUrl) return;
    const abortController = new AbortController();
    const fetchData = async () => {
      try {
        const result = await axios.post(
          props.apiConnectionUrl,
          {
            belongId: props.getBelongId ? props.belongId : undefined,
            token: props.getToken ? sessionStorage.getItem('accessToken') : undefined,
          },
          {
            signal: abortController.signal,
          },
        );
        const url = parseRule(props.filterFun, result.data);
        setRealUrl(url);
      } catch (error: any) {
        if (error.name === 'AbortError') {
          console.log('Request aborted');
        } else {
          console.error('API request error:', error);
        }
      }
    };
    fetchData();
    return () => {
      abortController.abort();
    };
  }, [props.apiConnectionUrl]);

  if (props.apiConnectionUrl) {
    return (
      <iframe key={_key} className={cls.iframe} loading="eager" src={realUrl ?? ''} />
    );
  }

  if (props.getGroupId) {
    let newUrl = props.url ?? '';
    if (props.url) {
      newUrl =
        props.url + (props.url.indexOf('?') != -1 ? '&key=' : '?key=') + props.groupId;
    }
    return <iframe key={_key} className={cls.iframe} loading="eager" src={newUrl} />;
  }
  if (!props.isNeedAccount) {
    let newUrl = props.url ?? '';
    if (props.url) {
      newUrl = props.url + (props.url.indexOf('?') != -1 ? '&' : '?') + '&t=' + _key;
    }
    return (
      <iframe
        id={props.iframeId}
        key={_key}
        className={cls.iframe}
        loading="eager"
        src={newUrl}
      />
    );
  }

  if (props.info.account && props.info.password) {
    let newUrl = props.url ?? '';
    if (props.url) {
      newUrl =
        props.url +
        (props.url.indexOf('?') != -1 ? '&' : '?') +
        'account=' +
        props.info.account +
        '&password=' +
        encodeURIComponent(props.info.password) +
        '&t=' +
        _key;
    }
    return (
      <iframe
        id={props.iframeId}
        key={_key}
        className={cls.iframe}
        loading="eager"
        src={newUrl}
      />
    );
  }
  return (
    <>
      <a
        style={{
          display: 'block',
          textDecoration: 'underline',
          fontSize: '18px',
          textAlign: 'center',
        }}
        onClick={() => {
          setShowAccountType('assetcloud2');
        }}>
        请先绑定系统账号
      </a>
      {showAccountType === 'assetcloud2' && (
        <AccoutModal
          info={{ key: 'assetcloud2', title: '共享云老版本' }}
          onOk={(result: any) => {
            props.onBindInfo(result);
            setShowAccountType('');
          }}
          onCancel={() => {
            setShowAccountType('');
          }}
        />
      )}
    </>
  );
};

export default defineElement({
  render(props, ctx) {
    const [info, setInfo] = useState<any>({});
    const [system, setSystem] = useState(props.system ?? { value: '' });
    const [isNeedAccount, setIsNeedAccountt] = useState<boolean>(false);
    useEffect(() => {
      setSystem(props.system ?? { value: '' });
      const sysValue = system.value ?? '';
      setIsNeedAccountt(sysValue && sysValue != '' ? true : false);
      const fetchData = async () => {
        const cachePath = 'account.' + orgCtrl.user.cache.fullId;
        const res: any = await orgCtrl.user.cacheObj.get(cachePath);
        if (sysValue && sysValue != '') {
          setIsNeedAccountt(true);
          if (res?.fullId && res[sysValue]) {
            setInfo(res[sysValue]);
          }
        }
      };
      fetchData();
    }, []);
    if (ctx.view.mode == 'design') {
      return (
        <Design
          {...props}
          iframeId={ctx.view.page.id}
          isNeedAccount={isNeedAccount}
          info={info}
          getGroupId={props.getGroupId}
          getToken={props.getToken}
          onBindInfo={(info: any) => {
            setInfo(info);
          }}
        />
      );
    }
    return (
      <IframeContent
        {...props}
        iframeId={ctx.view.page.id}
        url={props.url}
        isNeedAccount={isNeedAccount}
        getGroupId={props.getGroupId}
        getToken={props.getToken}
        groupId={ctx.view.page.shareId}
        info={info}
        onBindInfo={(info: any) => {
          setInfo(info);
        }}
      />
    );
    // return <iframe className={cls.iframe} loading="eager" src={props.url} />;
  },
  displayName: 'Iframe',
  meta: {
    props: {
      url: {
        type: 'string',
        label: '链接地址',
      },
      apiConnectionUrl: {
        type: 'string',
        label: '三方地址',
      },
      filterFun: {
        type: 'string',
        label: '过滤器函数',
      },
      system: {
        type: 'enum',
        label: '系统名称',
        options: [
          {
            value: 'assetcloud2',
            label: '共享云老版本',
          },
        ],
      },
      getGroupId: {
        type: 'boolean',
        label: '是否传递集群id',
        default: false,
      },
      getBelongId: {
        type: 'boolean',
        label: '是否传递归属Id',
        default: false,
      },
      getToken: {
        type: 'boolean',
        label: '是否传递令牌',
        default: false,
      },
    },
    type: 'Template',
    layoutType: 'full',
    photo: Cloud,
    description: '用于链接外部地址',
    label: '链接',
  },
});
