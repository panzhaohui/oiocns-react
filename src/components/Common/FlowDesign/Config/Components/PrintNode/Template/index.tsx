import React, { FC, useState } from 'react';
import './index.less';
import Template1 from './Template1';
import { IPrint, IWork, IWorkTask } from '@/ts/core';
import { model, schema } from '@/ts/base';
import useAsyncLoad from '@/hooks/useAsyncLoad';
import { Field } from 'devextreme/ui/filter_builder';
import { Form } from '@/ts/core/thing/standard/form';
import { isSnowflakeId } from '@/ts/base/common';
import orgCtrl from '@/ts/controller';
import { formatZhDate } from '@/utils/tools';

interface IProps {
  work: IWork | IWorkTask;
  printType: string;
  primaryForms: schema.XForm[];
  detailForms: schema.XForm[];
  print: IPrint;
  resource: any;
  type?: string;
}
interface FormMapping extends schema.XForm {
  xform: model.MappingData;
}
const Templates: FC<IProps> = ({
  work,
  primaryForms,
  detailForms,
  printType,
  print,
  resource,
  type,
}) => {
  //表单属性列表
  const [fields, setFields] = useState<any>([]);
  //可选表单列表
  const [forms, setForms] = useState<any>([]);

  const [loaded] = useAsyncLoad(async () => {
    const fields: Field[] = [];
    const tgs: FormMapping[] = [];
    const directory =
      work.cacheFlag == 'worktask' ? work.belong.directory : work.directory;
    for (const xform of [...primaryForms, ...detailForms]) {
      const form = new Form({ ...xform, id: xform.id + '_' }, directory);
      const xfields = await form.loadFields(false);
      xform.attributes.forEach((a) => {
        xfields.forEach((xfield) => {
          if (a.id == xfield.id) {
            if (!a.valueType) {
              a.valueType = xfield.valueType;
            }
          }
        });
      });
      fields.push(
        ...xfields.map((a) => {
          const name = `${form.name}--${a.name}`;
          switch (a.valueType) {
            case '数值型':
            case '货币型':
              return {
                ...a,
                xfield: {
                  name: xform.id + '-' + a.id,
                  caption: name,
                  formId: xform.id,
                  dataField: a.code,
                  dataType: 'number',
                },
              };
            case '日期型':
              return {
                ...a,
                xfield: {
                  name: xform.id + '-' + a.id,
                  caption: name,
                  dataField: a.code,
                  dataType: 'date',
                },
              };
            case '时间型':
              return {
                ...a,
                xfield: {
                  name: xform.id + '-' + a.id,
                  caption: name,
                  formId: xform.id,
                  dataField: a.code,
                  dataType: 'datetime',
                },
              };
            case '选择型':
            case '分类型':
              return {
                ...a,
                xfield: {
                  name: xform.id + '-' + a.id,
                  formId: xform.id,
                  caption: name,
                  dataField: a.code,
                  dataType: 'string',
                  lookup: {
                    displayExpr: 'text',
                    valueExpr: 'value',
                    allowClearing: true,
                    dataSource: a.lookups,
                  },
                },
              };
            default:
              return {
                ...a,
                xfield: {
                  name: xform.id + '-' + a.id,
                  caption: name,
                  dataField: xform.id + '-' + a.id,
                  dataType: 'string',
                },
              };
          }
        }),
      );
    }
    if (type == 'work') {
      fields.push({
        id: '888',
        name: formatZhDate(work.updateTime, 'YYYY年MM月DD日 HH:mm:ss'),
        valueType: '时间型',
        xfield: {
          name: '888-888',
          caption: '办事流程时间',
          dataField: '888-888',
          dataType: 'datetime',
        },
      });
    }
    if (
      type == 'work' &&
      (work as IWorkTask).instance &&
      (work as IWorkTask).instance!.tasks &&
      (work as IWorkTask).instance!.tasks!.length > 0
    ) {
      const tasksData = (work as IWorkTask).instance!.tasks!.filter(
        (a) => a.records && a.records.length > 0,
      );
      tasksData.forEach((a) => {
        if (a.records![0].createUser && isSnowflakeId(a.records![0].createUser)) {
          const createUser = orgCtrl.user.findMetadata<schema.XEntity>(
            a.records![0].createUser,
          );
          fields.push({
            id: '111',
            name: createUser && createUser.name,
            valueType: '描述型',
            xfield: {
              name: '111-111',
              caption: a.title + '---------------' + '审批人',
              dataField: '111-111',
              dataType: 'string',
            },
          });
        }
        fields.push({
          id: '222',
          name: '审批结果',
          status: a.records![0].status,
          valueType: '描述型',
          xfield: {
            name: '222-222',
            caption: a.title + '---------------' + '审批结果',
            dataField: '222-222',
            dataType: 'string',
          },
        });
        fields.push({
          id: '333',
          name: a.records![0].comment,
          valueType: '描述型',
          xfield: {
            name: '333-333',
            caption: a.title + '---------------' + '审批意见',
            dataField: '333-333',
            dataType: 'string',
          },
        });
      });
      fields.push({
        id: '444',
        name: work.belong._metadata.name,
        valueType: '描述型',
        xfield: {
          name: '444-444',
          caption: '办事单位',
          dataField: '444-444',
          dataType: 'string',
        },
      });
    }
    tgs.push(
      ...detailForms.map((a) => {
        return {
          ...a,
          xform: {
            type: '子表',
            id: a.id,
            formId: a.id,
            key: a.id,
            formName: a.name,
            typeName: '表单',
            trigger: a.id,
            code: '',
            name: `[子表]${a.name}`,
          },
        };
      }),
      ...primaryForms.map((a) => {
        return {
          ...a,
          xform: {
            type: '主表',
            id: a.id,
            formId: a.id,
            key: a.id,
            formName: a.name,
            typeName: '表单',
            trigger: a.id,
            code: '',
            name: `[主表]${a.name}`,
          },
        };
      }),
    );
    setForms(tgs);
    setFields(fields);
  }, [primaryForms, detailForms]);
  if (!loaded) return <></>;
  return (
    <>
      <Template1
        resource={resource}
        printType={printType}
        fields={fields}
        forms={forms}
        print={print}
      />
    </>
  );
};
export default Templates;
