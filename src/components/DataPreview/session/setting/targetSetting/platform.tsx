import { XDomain } from '@/ts/base/schema';
import { ISession, ITarget } from '@/ts/core';
import {
  Button,
  Card,
  Form,
  Input,
  message,
  Radio,
  Space,
  Spin,
  Table,
  Switch,
} from 'antd';
import React, { useState } from 'react';
import { useEffectOnce } from 'react-use';
import StyleVars from './theme/StyleVars';
import TaskSelectDialog from '@/components/DataPreview/session/setting/targetSetting/TaskSelectDialog';

interface IProps {
  target: ITarget;
  session: ISession;
  id: string;
}

export default function PlatformSetting({ target, session, id }: IProps) {
  const [loaded, setLoaded] = useState(false);
  const [setting, setSetting] = useState<XDomain>(null!);
  const [templates, setTemplates] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);

  useEffectOnce(() => {
    init();
  });
  async function init() {
    const s = await target.domain.loadDomainSetting();
    setSetting(s);
    setLoaded(true);
    const allTabs = await target.webSiteProvider.loadTabs();
    setTemplates(allTabs.filter((tab) => tab.groupName === 'platform'));
  }

  function updateSetting(setter: (setting: XDomain) => void) {
    setter(setting!);
    setSetting({ ...setting! });
  }

  async function saveDomain() {
    let s = setting!.domain || '';
    s = s.replace(/^https?:\/\//, '').replace(/\/$/, '');

    try {
      new URL('http://' + s);
    } catch (e) {
      message.error('请输入正确的域名');
      return;
    }

    try {
      await target.domain.saveDomainSetting(setting!);
      message.success('保存成功');
    } catch (error: any) {
      message.error(error.message || error);
    }
  }

  const columns = [
    { title: '序号', render: (_, __, idx) => idx + 1 },
    { title: '栏目名称', dataIndex: 'name' },
    { title: '关联任务', dataIndex: 'taskName' },
    {
      title: '是否公开',
      dataIndex: 'isPublic',
      render: (isPublic, item) => (
        <Switch
          checked={isPublic}
          onChange={async (checked) => {
            const updatedItem = { ...item, isPublic: checked };
            await target.webSiteProvider.updateTabs(updatedItem);
            setTemplates((prev) => prev.map((t) => (t.id === item.id ? updatedItem : t)));
          }}
        />
      ),
    },
    {
      title: '操作',
      render: (_, item) => (
        <Space>
          <Button
            onClick={() => {
              setEditItem(item);
              setModalOpen(true);
            }}>
            编辑
          </Button>
          <Button
            danger
            onClick={async () => {
              await target.webSiteProvider.removeTabs(item);
              setTemplates(templates.filter((t) => t.id !== item.id));
            }}>
            删除
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title={<h4>平台设置</h4>}
      id={id}
      className="setting-card"
      size="small"
      extra={
        <Button type="primary" onClick={() => saveDomain()}>
          保存
        </Button>
      }>
      <Spin spinning={!loaded}>
        {loaded && (
          <div>
            <div>
              <b>主题设置</b>
              <Form initialValues={setting}>
                <Form.Item label="主题" name={['theme', 'name']}>
                  <Radio.Group
                    value={setting.theme.name}
                    onChange={(e) =>
                      updateSetting((s) => (s.theme.name = e.target.value))
                    }>
                    <Radio value="default">默认</Radio>
                    <Radio value="custom">自定义</Radio>
                  </Radio.Group>
                </Form.Item>
                {setting.theme.name === 'custom' && (
                  <StyleVars
                    value={setting.theme.styleVars}
                    files={setting.staticFiles}
                    onChange={(e) => updateSetting((s) => (s.theme.styleVars = e))}
                    onFilesChange={(e) => updateSetting((s) => (s.staticFiles = e))}
                  />
                )}
              </Form>
            </div>
            <div>
              <div
                style={{ width: '100%', marginBottom: '8px' }}
                className="flex items-center">
                <b>网站设置</b>
              </div>
              <Form initialValues={setting}>
                <Form.Item label="网站域名" name="domain" required>
                  <Input
                    value={setting.domain}
                    onChange={(e) => updateSetting((s) => (s.domain = e.target.value))}
                  />
                </Form.Item>
              </Form>
            </div>

            <Card
              title="栏目设置"
              extra={
                <Button
                  onClick={() => {
                    setEditItem(null);
                    setModalOpen(true);
                  }}>
                  添加
                </Button>
              }>
              <Table columns={columns} dataSource={templates} rowKey="id" />
              {modalOpen && (
                <TaskSelectDialog
                  onOk={async (task) => {
                    const newItem = {
                      ...editItem,
                      name: task.name,
                      taskId: task.id,
                      taskName: task.name,
                      renderType: '任务',
                      isPublic: editItem?.isPublic ?? true,
                      groupName: 'platform',
                      targetId: target.id,
                    };
                    await target.webSiteProvider.updateTabs(newItem);
                    setModalOpen(false);
                    target.webSiteProvider
                      .loadTabs()
                      .then((tabs) =>
                        setTemplates(tabs.filter((tab) => tab.groupName === 'platform')),
                      );
                  }}
                  onCancel={() => setModalOpen(false)}
                />
              )}
            </Card>
          </div>
        )}
      </Spin>
    </Card>
  );
}
