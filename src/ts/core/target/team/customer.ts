import { OperateModel } from '@/ts/base/model';
import { model, schema } from '../../../base';
import { FileInfo, IFile, IFileInfo } from '../../thing/fileinfo';
import {
  entityOperates,
  fileOperates,
  memberOperates,
} from '../../public';
import { Directory, IDirectory } from '../../thing/directory';
import { ISession } from '../../chat/session';
import { IAgent } from './agent';
import { ITarget } from '../base/target';

/** 客户接口类 */
export interface ICustomer extends IFileInfo<schema.XTarget> {
  /** 是否为客户 */
  isMember: boolean;
  /** 客户会话 */
  session: ISession | undefined;
  /** 客户的用户 */
  target: ITarget;
}

/** 客户实现类 */
export class Customer extends FileInfo<schema.XTarget> implements ICustomer {
  constructor(_metadata: schema.XTarget, _agent: IAgent) {
    super(_metadata, _agent.directory);
  }
  isMember: boolean = true;
  get cacheFlag(): string {
    return 'members';
  }
  get groupTags(): string[] {
    return ['客户'];
  }
  get session(): ISession | undefined {
      return this.target.session;
  }
  async rename(_: string): Promise<boolean> {
    throw new Error('暂不支持.');
  }
  async copy(destination: IDirectory): Promise<boolean> {
    await destination.target.pullMembers([this.metadata]);
    return true;
  }
  async move(_: IDirectory): Promise<boolean> {
    throw new Error('暂不支持.');
  }
  async delete(): Promise<boolean> {
    throw new Error('暂不支持.');
  }
  async hardDelete(): Promise<boolean> {
    throw new Error('暂不支持.');
  }
  override operates(): OperateModel[] {
    const operates = [entityOperates.Remark, entityOperates.QrCode];
    if (
      this.metadata.id != this.directory.belongId &&
      this.directory.target.hasRelationAuth()
    ) {
      operates.unshift(memberOperates.Remove);
    }
    return operates;
  }
}
export class CustomerDirectory extends Directory {
  constructor(_agent: IAgent) {
    super(
      {
        ..._agent.directory.metadata,
        typeName: '客户目录',
        id: _agent.id + '__',
        name: `客户`,
      },
      _agent,
      _agent.directory,
    );
  }
  agent: IAgent = this.target as IAgent;
  accepts: string[] = ['人员', '单位'];
  get superior(): IFile {
    return this.target;
  }
  override content(): IFile[] {
      return this.agent.customers
        .map((i) => new Customer(i, this.agent))
        .sort((a, b) => (a.metadata.updateTime < b.metadata.updateTime ? 1 : -1));
  }
  override async loadContent(reload: boolean = false): Promise<boolean> {
    return await this.target.loadContent(reload);
  }
  override operates(): model.OperateModel[] {
    const operates: model.OperateModel[] = [];
    if (this.target.hasRelationAuth()) {
      if (this.target.user.copyFiles.size > 0) {
        operates.push(fileOperates.Parse);
      }
      operates.push(memberOperates.SettingIdentity);
      if ('superAuth' in this.target) {
        operates.unshift(memberOperates.SettingAuth);
        if ('stations' in this.target) {
          operates.unshift(memberOperates.SettingStation);
        }
      }
    }
    return operates;
  }
}
