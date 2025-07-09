import { IWareHousing } from '@/ts/core/abstractSpace/standard/warehousing';
import React, { useEffect, useState } from 'react';
import { XThing } from '@/ts/base/schema';
import { Cascader, Col, Modal, Result, Row, Space } from 'antd';
import { logger } from '@/ts/base/common';
import { CheckCard } from '@ant-design/pro-components';
import styles from '@/components/Space/search/index.module.less';
import SearchInput from '@/components/SearchInput';
import { AiOutlineSmile } from 'react-icons/ai';

interface IProps {
  formType: string;
  current: IWareHousing;
  finished: () => void;
}
const InventoryFrom: React.FC<IProps> = (props: IProps) => {
  const [select, setSelect] = useState<XThing[]>([]);
  const tableProps: IProps = props;
  const [checked, setChecked] = useState<string[]>([]);
  const [searchKey, setSearchKey] = useState<string>();
  const [dataSource, setDataSource] = useState<XThing[]>([]);
  const [searchPlace, setSearchPlace] = useState<string>();
  const [slot, setSlot] = useState<string | undefined>(undefined);
  useEffect(() => {
    setSearchPlace('请输入物资代码');
  }, [props]);

  useEffect(() => {
    if (searchKey) {
      searchList(searchKey);
    }
  }, [searchKey]);
  useEffect(() => {
    if (tableProps.formType === 'removeFromInventory') {
      loadThings().then(() => {});
    }
  }, [slot]);
  let modalTitle = '';
  switch (tableProps.formType) {
    case 'addToInventory':
      modalTitle = '上架';
      break;
    case 'removeFromInventory':
      modalTitle = '下架';
      break;
    default:
      return <></>;
  }
  const searchList = async (searchCode: string) => {
    if (searchCode) {
      let res: XThing[] = [];
      if (slot) {
        res = await tableProps.current.loadThing(slot, searchCode);
      }
      setDataSource(res);
    }
  };
  const loadThings = async () => {
    if (!slot) return;
    try {
      const things = await tableProps.current.loadThing(slot);
      setDataSource(things);
    } catch (error) {
      setDataSource([]);
    }
  };
  // 单位卡片渲染
  const infoList = () => {
    return (
      <CheckCard.Group
        bordered={false}
        multiple
        value={checked}
        style={{ width: '100%' }}
        onChange={(value: any) => {
          setChecked(value);
          let checkObjs: XThing[] = [];
          for (const thing of dataSource) {
            if (value.includes(thing.id)) {
              checkObjs.push(thing);
            }
          }
          setSelect(checkObjs);
        }}>
        <Row gutter={16} style={{ width: '100%' }}>
          {dataSource.map((thing) => (
            <Col span={24} key={thing.id}>
              <CheckCard
                bordered
                style={{ width: '100%' }}
                className={`${styles.card}`}
                title={
                  <Space>
                    {thing.id}
                    {/*<Tag color="blue">物资名称：{thing.id}</Tag>*/}
                  </Space>
                }
                value={thing.id}
                key={thing.id}
                // description={
                //   <Descriptions column={2} size="small" style={{ marginTop: 16 }}>
                //     <Descriptions.Item label="物资编号" span={2}>
                //       {thing.code}
                //     </Descriptions.Item>
                //   </Descriptions>
                // }
              />
            </Col>
          ))}
        </Row>
      </CheckCard.Group>
    );
  };
  return (
    <Modal
      destroyOnClose
      title={modalTitle}
      open={true}
      onOk={async () => {
        if (slot) {
          let result: boolean = false;
          switch (tableProps.formType) {
            case 'addToInventory':
              result = await tableProps.current.AddToInventory(
                slot,
                select.map((item) => item.id),
              );
              break;
            case 'removeFromInventory':
              modalTitle = '下架';
              result = await tableProps.current.RemoveFromInventory(
                slot,
                select.map((item) => item.id),
              );
              break;
            default:
              return;
          }
          if (result) {
            logger.info(`${modalTitle}成功`);
            if (tableProps.formType === 'removeFromInventory') {
              await loadThings();
            }
          } else {
            //logger.error(`${modalTitle}失败`);
          }
        }
      }}
      onCancel={props.finished}
      okButtonProps={{ disabled: select?.length < 1 }}
      width={670}>
      <div className={styles[`search-card`]}>
        <Cascader
          style={{ width: '50%', marginBottom: '24px' }}
          options={tableProps.current.selectOpt}
          onChange={(value) => {
            if (!value || !Array.isArray(value) || !value[1]) {
              setSlot(undefined);
              return;
            }
            try {
              const slot = tableProps.current.shelvesSlots.find(
                (item) => item.id === value[1],
              );
              if (!slot) {
                setSlot(undefined);
                return;
              }
              setSlot(slot.id);
            } catch (error) {
              setSlot(undefined);
            }
          }}
        />
        {modalTitle === '上架' ? (
          <SearchInput
            value={searchKey}
            placeholder={searchPlace}
            onChange={async (event) => {
              setSearchKey(event.target.value);
            }}
          />
        ) : (
          <></>
        )}
        {dataSource.length > 0 && infoList()}
        {searchKey && dataSource.length == 0 && (
          <Result icon={<AiOutlineSmile />} title={`抱歉，没有查询到相关的结果`} />
        )}
      </div>
    </Modal>
  );
};

export default InventoryFrom;
