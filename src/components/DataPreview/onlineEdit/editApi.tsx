// 在线编辑类型
export enum OnlineEditType {
    yozoKey = "yozo",
    markdownKey = "markdown",
}

export const OnlineEditTypeItems = [
    { key: OnlineEditType.markdownKey, text: 'Markdown' },
    { key: OnlineEditType.yozoKey, text: '永中' },
];

// onlineedit result information
export type OnlineEditResult = {
    code: number;
    message: string;
    data: any;
}
export type getOnlineEditPriviewParam = {
    fileVersionId: string;
    userName: string;
}
export type saveOnlineOfficeFileData = {
    processInstId: string;
    fileId: string, 
    fileVersionId: string;
}
export type getOnlineOfficeFileParam = {
    processInstId: string;
}

// onlineEdit Component props
export interface IOnlineEditProps {
    baseDomain: string;
    onUpload?: (data: FormData)=> Promise<OnlineEditResult>;
    getEditUrl?: (params: getOnlineEditPriviewParam) => Promise<OnlineEditResult>;
    getPreviewUrl?: (params: getOnlineEditPriviewParam) => Promise<OnlineEditResult>;
    saveOfficeFile?: (data: saveOnlineOfficeFileData) => Promise<OnlineEditResult>;
    getOfficeFile?: (params: getOnlineOfficeFileParam) => Promise<OnlineEditResult>;
}