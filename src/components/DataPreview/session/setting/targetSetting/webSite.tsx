import React from 'react';
import { Button, Card, Col, Row } from 'antd';
import { ISession, ITarget } from '@/ts/core';
import Banner from '../components/banner';
interface IProps {
  target: ITarget;
  session: ISession;
}
const WebSite: React.FC<IProps> = ({ target, session }) => {
  const { typeName } = target;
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

  return (
    <>
      <Card title="门户网页设置" extra={ExtraBtn()}>
        <Row>
          <Col span={24}>
            <Banner
              session={session}
              target={target}
              title="顶部展示图"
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
