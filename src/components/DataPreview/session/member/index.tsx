import { loadFileMenus } from '@/executor/fileOperate';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { command } from '@/ts/base';
import { IAgent, IFile } from '@/ts/core';
import { ITarget } from '@/utils/excel';
import { cleanMenus } from '@/utils/tools';
import { Spin } from 'antd';
import React, { useState, useEffect } from 'react';
import DirectoryViewer from '@/components/Directory/views';

export const RenderMemberDirectory: React.FC<{ target: ITarget; height?: string }> = ({
  target,
  height,
}) => {
  const [filter, setFilter] = useState('');
  const [content, setContent] = useState<IFile[]>(target.memberDirectory.content());

  const [loaded] = useAsyncLoad(async () => {
    if (target.members.length < 30) {
      await target.loadMembers(false);
      setContent(target.memberDirectory.content());
    }
  }, [target]);
  useEffect(() => {
    target.subscribe(() => setContent(target.memberDirectory.content()));
    return () => {
      if (filter && filter.length > 0) {
        target.loadMembers(false);
      }
    };
  }, [target, filter]);
  return (
    <Spin spinning={!loaded}>
      {loaded && (
        <DirectoryViewer
          extraTags={false}
          currentTag={'成员'}
          initTags={['成员']}
          selectFiles={[]}
          content={content}
          height={height}
          fileOpen={() => {}}
          contextMenu={(entity) => {
            const file = (entity as IFile) || target.memberDirectory;
            return {
              items: cleanMenus(loadFileMenus(file)) || [],
              onClick: ({ key }: { key: string }) => {
                if (key === 'joinFriend') {
                  command.emitter('executor', key, target);
                } else {
                  command.emitter('executor', key, file);
                }
              },
            };
          }}
          onScrollEnd={async () => {
            if (target.memberFilterCount > target.members.length) {
              await target.loadMembers(false, filter);
              setContent([...target.memberDirectory.content()]);
            }
          }}
          onFilter={async (value) => {
            setFilter(value);
            await target.loadMembers(false, value);
            setContent([...target.memberDirectory.content()]);
          }}
        />
      )}
    </Spin>
  );
};

export const RenderCustomerDirectory: React.FC<{ agent: IAgent; height?: string }> = ({
  agent,
  height,
}) => {
  const [filter, setFilter] = useState('');
  const [content, setContent] = useState<IFile[]>(agent.customerDirectory.content());

  const [loaded] = useAsyncLoad(async () => {
    if (agent.customers.length < 30) {
      await agent.loadCustomer(false);
    }
  }, [agent]);

  useEffect(() => {
    agent.subscribe(() => setContent(agent.customerDirectory.content()));
    return () => {
      if (filter && filter.length > 0) {
        agent.loadCustomer(false);
      }
    };
  }, [agent, filter]);
  return (
    <Spin spinning={!loaded}>
      {loaded && (
        <DirectoryViewer
          extraTags={false}
          currentTag={'客户'}
          initTags={['客户']}
          selectFiles={[]}
          content={content}
          height={height}
          fileOpen={() => {}}
          contextMenu={(entity) => {
            const file = (entity as IFile) || agent.customerDirectory;
            return {
              items: cleanMenus(loadFileMenus(file)) || [],
              onClick: ({ key }: { key: string }) => {
                command.emitter('executor', key, file);
              },
            };
          }}
          onScrollEnd={async () => {
            if (agent.customerCount > agent.customers.length) {
              await agent.loadCustomer(false, filter);
              setContent([...agent.customerDirectory.content()]);
            }
          }}
          onFilter={async (value) => {
            setFilter(value);
            await agent.loadCustomer(false, value);
            setContent([...agent.customerDirectory.content()]);
          }}
        />
      )}
    </Spin>
  );
};
