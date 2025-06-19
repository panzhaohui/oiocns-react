import axios from 'axios';
import { IOnlineEditProps, OnlineEditResult, getOnlineEditPriviewParam, saveOnlineOfficeFileData, getOnlineOfficeFileParam } from './editApi';

export default class YozoOnlineEditProps implements IOnlineEditProps {
    baseDomain: string;
    
    constructor(_baseDomain: string) {
        this.baseDomain = _baseDomain;
    }

    async onUpload(data: FormData): Promise<OnlineEditResult> {
        const res = await axios.request({
            headers: {
              'Content-Type': 'multipart/form-data',
              'Authorization': sessionStorage.getItem('accessToken'),
            },
            url: `${this.baseDomain}/api/yozo/online/upload`,
            method: 'post',
            responseType: 'json',
            data: data,
        })
        return res.data;
    }

    async getEditUrl(params: getOnlineEditPriviewParam): Promise<OnlineEditResult> {
        const res = await axios.request({
            headers: {
                'Authorization': sessionStorage.getItem('accessToken')
            },
            url: `${this.baseDomain}/api/yozo/online/edit/url`,
            method: 'post',
            responseType: 'json',
            params: params,
        })
        return res.data;
    }
    async getPreviewUrl(params: getOnlineEditPriviewParam): Promise<OnlineEditResult> {
        const res = await axios.request({
            headers: {
                'Authorization': sessionStorage.getItem('accessToken')
            },
            url: `${this.baseDomain}/api/yozo/online/file/preview`,
            method: 'get',
            responseType: 'json',
            params: params,
        })
        return res.data;
    }
    
    async saveOfficeFile(data: saveOnlineOfficeFileData): Promise<OnlineEditResult> {
        const res = await axios.request({
            headers: {
                'Authorization': sessionStorage.getItem('accessToken')
            },
            url: `${this.baseDomain}/api/document/save`,
            method: 'post',
            responseType: 'json',
            data: data,
        })
        return res.data;
    }
    async getOfficeFile(params: getOnlineOfficeFileParam): Promise<OnlineEditResult> {
        const res = await axios.request({
            headers: {
                'Authorization': sessionStorage.getItem('accessToken')
            },
            url: `${this.baseDomain}/api/document/get`,
            method: 'get',
            responseType: 'json',
            params: params,
        })
        return res.data;
    }
}