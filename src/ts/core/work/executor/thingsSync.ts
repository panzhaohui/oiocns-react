import { ThingsSyncExecutor } from '@/ts/base/model';
import { Executor } from '.';
import { FormData } from './index';
import orgCtrl from '@/ts/controller';
/**
 * 台账信息同步
 */
export class ThingsSync extends Executor<ThingsSyncExecutor> {
  /**
   * 执行台账信息同步任务
   * @param data 表单数据
   */
  async execute(data: FormData): Promise<boolean> {
    try {
      // 获取当前实例数据
      const instance = this.task.instanceData;
      if (!instance) {
        return false;
      }
      if (Array.isArray(instance.changeItems) && instance.changeItems.length > 0) {
        await Promise.all(
          instance.changeItems.map(async (item: any) => {
            const target = orgCtrl.targets.find((target) => target.id === item.belongId);
            await target?.resource.thingColl.replace(item);
          }),
        );
      }
      return true;
    } catch (error) {
      console.error('error:', error);
      return false;
    }
  }
}
