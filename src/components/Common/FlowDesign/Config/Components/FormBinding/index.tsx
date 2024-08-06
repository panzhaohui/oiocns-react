import React, { useEffect, useState } from 'react';
import { Card, Divider } from 'antd';
import cls from './index.module.less';
import { WorkNodeDisplayModel } from '@/utils/work';
import { FormInfo } from '@/ts/base/model';
import { command, schema } from '@/ts/base';
import { IForm, Form as SForm } from '@/ts/core/thing/standard/form';
import { IBelong } from '@/utils/excel';
import ShareShowComp from '@/components/Common/ShareShowComp';
import { FormOption } from './option';
import { IWork } from '@/ts/core';
import OpenFileDialog from '@/components/OpenFileDialog';
import useAsyncLoad from '@/hooks/useAsyncLoad';

interface IProps {
  title: string;
  work: IWork;
  belong: IBelong;
  formType: '主表' | '子表';
  current: WorkNodeDisplayModel;
}

const BackPolicy: React.FC<IProps> = (props) => {
  const [open, setOpen] = useState<boolean>(false);
  const [forms, setForms] = useState<FormInfo[]>([]);
  useEffect(() => {
    if (props.formType == '主表') {
      setForms(props.current.primaryForms);
    } else {
      setForms(props.current.detailForms);
    }
  }, [props.current]);
  const [formLoaded, allForms] = useAsyncLoad(async () => {
    return await props.work.application.loadAllForms();
  });
  const formViewer = React.useCallback((form: schema.XForm) => {
    command.emitter(
      'executor',
      'open',
      new SForm({ ...form, id: '_' + form.id }, props.belong.directory),
      'preview',
    );
  }, []);
  return (
    <>
      <Card
        type="inner"
        title={
          <div>
            <Divider type="vertical" className={cls['divider']} />
            <span>{props.title}</span>
          </div>
        }
        className={cls[`card-info`]}
        extra={
          <a
            onClick={() => {
              setOpen(true);
            }}>
            添加
          </a>
        }>
        {forms.length > 0 && (
          <span>
            <ShareShowComp
              key={'表单'}
              departData={forms}
              onClick={formViewer}
              deleteFuc={(id: string) => {
                props.current.primaryForms = forms.filter((a) => a.id != id);
                setForms(props.current.primaryForms);
              }}
              tags={(id) => {
                const info = props.current.primaryForms.find((a) => a.id == id);
                if (info) {
                  return (
                    <FormOption work={props.work} operateRule={info} typeName="主表" />
                  );
                }
              }}
            />
          </span>
        )}
      </Card>
      <>
        {open && formLoaded && (
          <OpenFileDialog
            multiple
            title={`选择${props.formType}表单`}
            rootKey={props.work.application.key}
            accepts={['表单', '报表']}
            fileContents={allForms}
            excludeIds={forms.map((i) => i.id)}
            leftShow={false}
            rightShow={false}
            onCancel={() => setOpen(false)}
            onOk={(files) => {
              if (files.length > 0) {
                const forms = (files as unknown[] as IForm[]).map((i) => i.metadata);
                props.current.primaryForms.push(
                  ...forms.map((a) => {
                    return {
                      ...a,
                      allowAdd: false,
                      allowEdit: false,
                      allowSelect: false,
                    };
                  }),
                );
                setForms(props.current.primaryForms);
              }
              setOpen(false);
            }}
          />
        )}
      </>
    </>
  );
};
export default BackPolicy;
