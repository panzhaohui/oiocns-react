import React from 'react';
import { Button, Card, Col, Row } from 'antd';
import { ISession, ITarget } from '@/ts/core';
import Banner from '../components/banner';
interface IProps {
  target: ITarget;
  session: ISession;
}
const WebSite: React.FC<IProps> = ({ target, session }) => {
  const [edit, setEdit] = React.useState(false);
  const ExtraBtn = () => {
    return (
      <Button
        type="primary"
        onClick={() => {
          setEdit(true);
        }}>
        编辑信息
      </Button>
    );
  };
  // 序号 栏目名称 展示模板 页面模板 备注
  return (
    <>
      <Card title="首页网站设置" extra={ExtraBtn()}>
        <Row>
          <Col span={24}>
            <Banner
              session={session}
              target={target}
              title="封面"
              bannerkey="workbench"
              multi={false}
            />
          </Col>
        </Row>
      </Card>
    </>
  );
};

export default WebSite;
