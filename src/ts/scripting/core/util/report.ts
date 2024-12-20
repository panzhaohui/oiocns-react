import { XAttribute, XForm, XReport, XSheet } from "@/ts/base/schema";
import _ from "lodash";

export function isReport(form: XForm | XReport): form is XReport {
  return form.typeName === '表格';
}

