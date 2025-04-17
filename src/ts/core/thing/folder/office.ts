import { SpecialFolderBase } from '.';
import { IDirectory } from '../directory';
import { ISysFileInfo } from '../systemfile';

export default class OfficeFolder extends SpecialFolderBase<typeof officeTypes> {
  constructor(directory: IDirectory) {
    super(directory, officeTypes);
  }
  fileFilter(files: ISysFileInfo[]): ISysFileInfo[] {
    return files.filter((file) =>
      (officeTypes as any as string[]).includes(
        (file.filedata.extension || '-').toLowerCase(),
      ),
    );
  }
}

/* prettier-ignore */
export const officeTypes = [
  '.doc', '.docx',
  '.xls', '.xlsx',
  '.ppt', '.pptx',
  '.pdf',
  '.md',
] as const;
