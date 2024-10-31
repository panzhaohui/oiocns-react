import { schema } from '@/ts/base';
import { deepClone } from '@/ts/base/common';
import { BaseTemplate, IPageTemplate } from '.';
import { IDirectory } from '../../directory';

type NullableCtn = schema.DashboardContent | undefined;

export interface IDashboardTemplate extends IPageTemplate<NullableCtn> {
  updateChartList(num: number): void;
  addChartItem(chartItem: object): void;
  removeChartItem(chartItem: object): void;
}

export class DashboardTemplate extends BaseTemplate<NullableCtn> implements IDashboardTemplate {
  constructor(_metadata: schema.XDashboardTemplate, _directory: IDirectory) {
    super(_metadata, _directory);
  }

  updateChartList(newChartList: any) {
    this.metadata.chartList = deepClone(newChartList);
  }

  addChartItem(chartItem: object): void {
    let tempChartList = [];
    const newItem = {
      ...chartItem,
      checked: true
    }
    if (Array.isArray(this.metadata.chartList)) {
      tempChartList = deepClone(this.metadata.chartList)
      tempChartList.push(newItem);
    } else {
      tempChartList.push(newItem)
    }
    this.metadata.chartList = tempChartList;
  }

  removeChartItem(chartItem: any): void {
    const tempChartList = deepClone(this.metadata.chartList);
    const index = tempChartList.findIndex((item: any) => item.id === chartItem.id)
    if (index !== -1) {
      tempChartList.splice(index, 1);
      this.metadata.chartList = tempChartList;
    }
  }
}
