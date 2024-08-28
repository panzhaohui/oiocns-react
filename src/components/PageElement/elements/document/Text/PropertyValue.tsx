import React, { ReactNode } from 'react';
import { defineElement } from '../../defineElement';
import { ExistTypeMeta } from '@/ts/element/ElementMeta';
import { SEntity } from '@/ts/element/standard';
import EntityIcon from '@/components/Common/GlobalComps/entityIcon';
import type DocumentViewerManager from '@/executor/open/document/view/ViewerManager';

export default defineElement({
  render(props, ctx) {
    const isDesign = ctx.view.mode == 'design';

    let content: ReactNode = null;
    if (ctx.view.mode == 'design') {
      content = props.prop ? (
        <EntityIcon
          entity={
            {
              ...props.prop,
              typeName: '属性',
            } as any
          }
          showName
        />
      ) : (
        '（未绑定）'
      );
    } else {
      if (!props.prop) {
        content = '';
      } else {
        const manager = ctx.view as DocumentViewerManager;
        const data = manager.dataset.data;

        let name = data[props.prop.id + 'Name'];
        let value = data[props.prop.id];
        if (name) {
          content = name;
        } else {
          content = manager.dataset.formatFieldValue(value, props.prop.id);
        }
      }
    }
    return (
      <span
        className={['document-property-value', isDesign ? 'is-design' : ''].join(' ')}>
        {content}
      </span>
    );
  },
  displayName: 'PropertyValue',
  meta: {
    label: '属性值',
    type: 'Document',
    props: {
      prop: {
        type: 'type',
        label: '属性',
        typeName: 'propertyFile',
      } as ExistTypeMeta<SEntity | undefined>,
    },
    childrenFilter: () => {
      return false;
    },
  },
});
