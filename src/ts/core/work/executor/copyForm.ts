import { Executor } from '.';
import { FormData } from './index';
import { CopyFormExecutor } from '@/ts/base/model';
import { kernel } from '@/ts/base';

/**
 * 复制数据到子表
 */
export class CopyForm extends Executor<CopyFormExecutor> {
    async execute(data: FormData): Promise<boolean> {
        const instance = this.task.instanceData;
        if (!instance) {
            return false;
        }
        this.metadata.copyForm.forEach((executor) => {
            const originData = instance.data[executor[0].id]
            const targetData = instance.data[executor[1].id]
            const fields = instance.fields[executor[1].id]
            originData[0].after.forEach(async (data) => {
                const res = await kernel.createThing(this.task.metadata.belongId, [], targetData[0].formName);
                const _copyData: any = res.data[0]
                fields.forEach((field) => {
                    if (data[field.id]) {
                        _copyData[field.id] = data[field.id]
                    }
                })
                targetData[0].after.push(_copyData)
            })
        })
        return true;
    }
}
