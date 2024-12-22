import { XForm, XReception, XReport, XSheet } from '@/ts/base/schema';
import { FormContextData } from './rule';
import { FiledLookup } from '@/ts/base/model';
import { IBelong } from '@/ts/core';

export interface FormInfo {
  id: string;
  code: string;
  typeName: string;
  isPrimaryForm: boolean;
  /** 如果是sheet，会加一个report的ID */
  reportId?: string;
  form: XForm | XReport | XSheet;
}

export interface IFormDataHost {
  readonly formCodeMap: Dictionary<string>;
  readonly formData: FormContextData;
  readonly formInfo: Dictionary<FormInfo>;
  readonly speciesMap: Dictionary<FiledLookup[]>;
  readonly reception?: XReception;
  belong:IBelong;
}

export type FormType = '主表' | '子表';
export type DetailOperationType =
  | 'add'
  | 'update'
  | 'remove'
  | 'detail'
  | 'printEntity'
  | 'copy';

export interface IService {
  init(): boolean | Error;
  dispose(): void;
}
