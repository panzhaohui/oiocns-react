import { FileItemModel } from '@/ts/base/model';
import { IDirectory } from '../directory';
import { ISysFileInfo } from '../systemfile';

export interface ISpecialFolder<T extends readonly string[] = string[]> {
  spaceDirectory: IDirectory;
  fileTypes: T;
  files: ISysFileInfo[];
  /** 启动后台加载文件信息 */
  startLoadFiles(options: ILoadFileOptions): void;
}

export interface ILoadFileOptions {
  onFoundFiles: (files: ISysFileInfo[], finished: boolean) => void;
  onNextDirectory?: (directory: IDirectory) => void;
  onError: (error: Error) => void;
  cancelToken?: AbortSignal;
}

export abstract class SpecialFolderBase<T extends readonly string[]>
  implements ISpecialFolder<T>
{
  constructor(directory: IDirectory, fileTypes: T) {
    this.spaceDirectory = directory;
    this.fileTypes = fileTypes;
  }

  spaceDirectory: IDirectory;
  fileTypes: T;
  files: ISysFileInfo[] = [];
  allDirectories: IDirectory[] = [];

  fileLoaded = false;

  abstract fileFilter(files: ISysFileInfo[]): ISysFileInfo[];

  async startLoadFiles(options: ILoadFileOptions) {
    const signal = options.cancelToken ?? new AbortSignal();
    const checkAbort = () => {
      if (signal.aborted) {
        signal.removeEventListener('abort', checkAbort);
        options.onError(new Error(signal.reason || '操作被取消'));
      }
    };

    const loadSpaceDirectory = async (directory: IDirectory) => {
      await directory.resource.preLoad();
  
      for await (const directories of this.loadAllDirectory(directory)) {
        this.allDirectories.push(...directories);
        checkAbort();
        for (const dir of directories) {
          options.onNextDirectory?.(dir);
          let files = await dir.loadFiles();
          files = this.fileFilter(files);
          this.files.push(...files);
          options.onFoundFiles(files, false);  
          checkAbort();
        }
      }
    };

    try {
      checkAbort();
      signal.addEventListener('abort', checkAbort);

      await loadSpaceDirectory(this.spaceDirectory);

      options.onFoundFiles([], true);  
    } catch (error: any) {
      options.onError(error);
    }
  }

  

  async *loadAllDirectory(directory: IDirectory, reload: boolean = false): AsyncGenerator<IDirectory[]> {
    yield [directory];

    const dirs = await directory.standard.loadDirectorys(reload);
    for (const item of dirs) {
      yield* this.loadAllDirectory (item, reload);
    }

    // 不查应用，因为应用里不能放文件
    // const apps = await directory.standard.loadApplications(reload);
    // for (const item of apps) {
    //   yield* this.loadAllDirectory(item as any, reload);
    // }
  }
}
