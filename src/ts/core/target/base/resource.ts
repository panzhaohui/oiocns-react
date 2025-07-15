import { schema } from '@/ts/base';

class TargetResource {
  private loadedTargetIds: string[];
  private membersMap: Map<string, schema.XTarget[]>;
  private customersMap: Map<string, schema.XTarget[]>;
  constructor() {
    this.loadedTargetIds = [];
    this.membersMap = new Map<string, schema.XTarget[]>();
    this.customersMap = new Map<string, schema.XTarget[]>();
  }
  loaded(targetId: string): boolean {
    return this.loadedTargetIds.includes(targetId);
  }
  setLoaded(targetId: string) {
    if (!this.loaded(targetId)) {
      this.loadedTargetIds = [targetId, ...this.loadedTargetIds];
    }
  }
  members(targetId: string): schema.XTarget[] {
    return this.membersMap.get(targetId) || [];
  }
  customers(targetId: string): schema.XTarget[] {
    return this.customersMap.get(targetId) || [];
  }
  pullMembers(targetId: string, members: schema.XTarget[]) {
    members = members.filter((i) => this.members(targetId).every((j) => i.id != j.id));
    this.membersMap.set(targetId, [...this.members(targetId), ...members]);
  }
  pullCustomer(targetId: string, customers: schema.XTarget[]) {
    customers = customers.filter((i) =>
      this.customers(targetId).every((j) => i.id != j.id),
    );
    this.customersMap.set(targetId, [...this.customers(targetId), ...customers]);
  }
  removeMembers(targetId: string, members: schema.XTarget[]) {
    this.membersMap.set(
      targetId,
      this.members(targetId).filter((i) => members.every((j) => i.id != j.id)),
    );
  }
  memberClear(targetId: string) {
    this.membersMap.delete(targetId);
  }
  customerClear(targetId: string) {
    this.customersMap.delete(targetId);
  }
}

export default new TargetResource();
