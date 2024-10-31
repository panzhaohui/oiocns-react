import React, { useEffect, useState } from 'react';
import FormView from './form';
import WorkStart from './work';
import TaskContent from './task';
import TransferView from './transfer';
import EntityPreview from './entity';
import Directory from './directory';
import EntityForm from '../operate/entityForm';
import { IDirectory, IEntity, ISysFileInfo, TargetType } from '@/ts/core';
import JoinApply from './task/joinApply';
import { model, schema } from '@/ts/base';
import TemplateView from './page';
import MallTemplateView from './mallTemplate';
import { DashboardTemplateView } from './dashboardTemplate';
import ThingPreview from './thing';
import { PreviewDialog } from '@/components/DataPreview';
import PropertyModal from './property';
import SpeciesModal from './species';
import GroupDynamics from './groupdynamics';
import Print from './print';
import DistributionTask from './distributiontask';
import Distribution from './distribution';
import ReportTreeModal from '@/executor/design/reportTreeModal';
import DictFormView from './form/dictFormView';
import ViewView from './view';
import { EntityFiles } from 'oiocns-editer';
import 'oiocns-editer/dist/style.css';
import FullScreenModal from '@/components/Common/fullScreen';
import { shareOpenLink } from '@/utils/tools';
import SpaceTemplateView from './spaceTemplate';

const audioExt = ['.mp3', '.wav', '.ogg'];

const officeExt = ['.md', '.pdf', '.xls', '.xlsx', '.doc', '.docx', '.ppt', '.pptx'];
const codeExt = ['.vue', '.tsx', '.jsx', '.js', '.json', '.html', '.java', 'ts'];
const videoExt = ['.mp4', '.avi', '.mov', '.mpg', '.swf', '.flv', '.mpeg'];
const remarkTypes: any = {
  分类: 'Species',
  字典: 'Dict',
  属性: 'Property',
  目录: 'Dir',
  序列: 'Sequence',
};
interface IOpenProps {
  cmd: string;
  entity:
    | IEntity<schema.XEntity>
    | ISysFileInfo
    | model.FileItemShare
    | schema.XEntity
    | undefined;
  finished: () => void;
}
const ExecutorOpen: React.FC<IOpenProps> = (props: IOpenProps) => {
  const [dictLength, setDictLength] = useState<number | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>();
  useEffect(() => {
    const getDictLength = async () => {
      await (props.entity as any)?.load();
      const fields = await (props.entity as any)?.loadFields();
      const species = fields.filter((i: any) => i.options?.species);
      let sumOfLengths = species.reduce((total: number, obj: any) => {
        return total + obj.lookups.length;
      }, 0);
      setDictLength(sumOfLengths);
      setIsLoaded(true);
    };
    if (['表单', '报表', '视图'].includes((props.entity as schema.XEntity)?.typeName)) {
      getDictLength();
    }
  }, [props.entity, isLoaded]);
  if (props.entity === undefined) return <></>;
  if ('size' in props.entity || 'filedata' in props.entity) {
    const data = 'size' in props.entity ? props.entity : props.entity.filedata;
    const isDcm = data.extension === '.dcm';
    const isCode = codeExt.includes(data.extension ?? '-');
    const isVideo =
      data.contentType?.startsWith('video') || videoExt.includes(data.extension ?? '-');
    const isOffice = officeExt.includes(data.extension ?? '-');
    const isImage = data.contentType?.startsWith('image');
    const isAudio =
      data.contentType?.startsWith('audio') || audioExt.includes(data.extension ?? '-');
    let mkHtml = '<p></p>';
    const getHtml = (html: any) => {
      mkHtml = html;
    };
    const mkSave = async () => {
      //保存方法，目前只有md文件
      let type; //给传递的类型
      let content; //给传递的内容
      switch (data.extension) {
        case '.md':
          content = mkHtml;
          type = 'text/markdown';
          break;
        case '.pdf':
          content = ''; //后续office东西放入
          type = 'application/pdf';
          break;
        case '.doc':
          content = ''; //后续office东西放入
          type = 'application/msword';
          break;
        case '.docx':
          content = ''; //后续office东西放入
          type =
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          break;
        case '.xls':
          content = ''; //后续office东西放入
          type = 'application/vnd.ms-excel';
          break;
        case '.xlsx':
          content = ''; //后续office东西放入
          type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        default:
          content = '';
          type = '';
          break;
      }
      let directory = (props.entity as unknown as IDirectory).directory;
      await (props.entity as unknown as IDirectory).delete();
      let blob = new Blob([content], { type: type });
      const file = new File([blob], data.name);
      await directory.createFile(data.name, file);
      props.finished();
    };
    data.extension = data.extension?.toLowerCase();
    if (isDcm || isCode || isVideo || isOffice) {
      return (
        <FullScreenModal
          onSave={['.md'].includes(data.extension ?? '') ? mkSave : undefined}
          fullScreen={isOffice ?? false}
          hideMaxed={isCode || isOffice ? false : true}
          centered
          open={true}
          destroyOnClose
          title={data.name}
          width={isOffice ? '80vw' : isCode ? 900 : 850}
          bodyHeight={isOffice ? '80vh' : isVideo ? 500 : 600}
          onCancel={() => props.finished()}>
          <EntityFiles
            type={isVideo ? '.video' : data.extension!}
            name={data.name}
            link={shareOpenLink(data.shareLink!)}
            requestType="wadouri"
            poster={shareOpenLink(data.poster)}
            contentType={data.contentType}
            getHtml={['.md'].includes(data.extension ?? '') ? getHtml : undefined}
          />
        </FullScreenModal>
      );
    }
    if (isImage || isAudio) {
      return (
        <EntityFiles
          type={isImage ? '.image' : '.audio'}
          name={data.name}
          link={shareOpenLink(data.shareLink!)}
          finished={props.finished}
          shareFile={data}
        />
      );
    }
  } else if ('key' in props.entity) {
    switch (props.entity.typeName) {
      case '目录':
      case '应用':
      case '模块':
        return <Directory current={props.entity as any} finished={props.finished} />;
      case '表单':
      case '报表':
        if (dictLength && dictLength > 2000) {
          return (
            <DictFormView
              form={(props.entity as any)?.metadata}
              directory={(props.entity as any)?.directory}
              finished={props.finished}
            />
          );
        } else {
          return <FormView form={props.entity as any} finished={props.finished} />;
        }
      case '视图':
        return (
          <ViewView
            current={props.entity as any}
            cmdType={props.cmd}
            finished={props.finished}
          />
        );
      case '迁移配置':
        return <TransferView current={props.entity as any} finished={props.finished} />;
      case '页面模板':
        return <TemplateView current={props.entity as any} finished={props.finished} />;
      case '数据模板':
        return (
          <DashboardTemplateView
            current={props.entity as any}
            finished={props.finished}
          />
        );
      case '商城模板':
        return (
          <MallTemplateView current={props.entity as any} finished={props.finished} />
        );
      case '空间模板':
        return (
          <SpaceTemplateView current={props.entity as any} finished={props.finished} />
        );
      case '任务':
        return (
          <DistributionTask current={props.entity as any} finished={props.finished} />
        );
      case '分发任务':
        return <Distribution current={props.entity as any} finished={props.finished} />;
      case '报表树':
        return (
          <ReportTreeModal
            current={props.entity as any}
            readonly
            finished={props.finished}
          />
        );
      case '打印模板':
        return (
          <Print
            formType={'添加'}
            current={props.entity as any}
            finished={props.finished}
          />
        );
      case '办事':
      case '集群模板':
        return (
          <WorkStart
            key={props.entity.key}
            current={props.entity as any}
            finished={() => {
              props.finished();
            }}
          />
        );
      case '加用户':
        return (
          <>
            <JoinApply
              key={props.entity.key}
              current={props.entity as any}
              finished={props.finished}
            />
          </>
        );
      case '子流程':
        if (props.cmd === 'open') {
          return (
            <WorkStart
              key={props.entity.key}
              current={props.entity as any}
              finished={() => {
                props.finished();
              }}
            />
          );
        } else {
          return (
            <TaskContent
              key={props.entity.key}
              current={props.entity as any}
              finished={props.finished}
            />
          );
        }
      case '事项':
        return (
          <TaskContent
            key={props.entity.key}
            current={props.entity as any}
            finished={props.finished}
          />
        );
      case '物详情':
      case '引用型':
        return (
          <ThingPreview
            key={props.entity.key}
            entity={props.entity as any}
            finished={props.finished}
          />
        );
      case '属性':
        return <PropertyModal current={props.entity as any} finished={props.finished} />;
      case '字典':
      case '分类':
        return <SpeciesModal current={props.entity as any} finished={props.finished} />;
      default:
        if (remarkTypes[props.entity.typeName]) {
          return (
            <EntityForm
              cmd={`remark${remarkTypes[props.entity.typeName]}`}
              entity={props.entity}
              finished={props.finished}
            />
          );
        }
        if (Object.values(TargetType).includes(props.entity.typeName as TargetType)) {
          return <PreviewDialog entity={props.entity} onCancel={props.finished} />;
        }
    }
  } else if ('metadata' in props.entity) {
    return <GroupDynamics share={props.entity} finished={props.finished} />;
  } else {
    return <EntityPreview entity={props.entity} finished={props.finished} />;
  }
  return <></>;
};

export default ExecutorOpen;
