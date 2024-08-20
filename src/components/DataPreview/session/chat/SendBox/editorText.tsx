import '@wangeditor/editor/dist/css/style.css'; // 引入 css

import React, { useState, useEffect } from 'react';
import { Editor, Toolbar } from '@wangeditor/editor-for-react';
import { IDomEditor, IEditorConfig, IToolbarConfig } from '@wangeditor/editor';
import orgCtrl from '@/ts/controller';
import { ISysFileInfo } from '@/ts/core';

interface IProps {
  onSelected: (file: ISysFileInfo) => void;
  onChange: (html: string) => void;
}
const EditorText: React.FC<IProps> = ({ onSelected, onChange }) => {
  // editor 实例
  const [editor, setEditor] = useState<IDomEditor | null>(null); // TS 语法

  // 编辑器内容
  const [html, setHtml] = useState<string>('');

  // 编辑器配置
  const editorConfig: Partial<IEditorConfig> = {
    placeholder: '请输入内容...',
    customPaste(editor, e) {
      let items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
            const blob = items[i].getAsFile();
            // blob &&
            // compressImage(blob, 0.7, function (compressedBlob) {
            var newFile = new File([blob], blob.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            let file = newFile as File;
            const imgUrl = URL.createObjectURL(file);
            setHtml(html + `<img src='${imgUrl}'></img>`);
            //   orgCtrl.user.directory.createFile(file.name, file).then((res) => {
            onSelected(imgUrl);
            //   });
            // });
          }
        }
      }

      e.preventDefault();
      return false;
    },
  };
  const compressImage = (blob, quality, callback) => {
    // 创建一个 FileReader 来读取 Blob 对象
    var reader = new FileReader();

    // 当 FileReader 读取完成后，会触发 onload 事件
    reader.onload = function (event) {
      // 创建一个 Image 对象
      var img = new Image();

      // 当 Image 对象加载完成后，会触发 onload 事件
      img.onload = function () {
        // 创建一个 canvas 元素，其尺寸与图像相同
        var canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;

        // 获取 canvas 的 2D 渲染上下文
        var ctx = canvas.getContext('2d');

        // 将图像绘制到 canvas 上（此时图像尺寸与canvas相同，所以无需缩放）
        ctx.drawImage(img, 0, 0, img.width, img.height);

        // 将 canvas 的内容转换为 Blob 对象
        canvas.toBlob(
          function (compressedBlob) {
            // 调用回调函数，将压缩后的 Blob 对象作为参数传递
            callback(compressedBlob);
          },
          'image/jpeg',
          quality,
        );
      };

      // 设置 Image 对象的 src 属性为 FileReader 读取的 DataURL
      img.src = event.target.result;
    };

    // 读取 Blob 对象为 DataURL
    reader.readAsDataURL(blob);
  };

  // 及时销毁 editor ，重要！
  useEffect(() => {
    return () => {
      if (editor == null) return;
      editor.destroy();
      setEditor(null);
    };
  }, [editor]);

  return (
    <>
      <Editor
        defaultConfig={editorConfig}
        value={html}
        onCreated={setEditor}
        onChange={(editor) => {
          console.log('editor', editor);
          setHtml(editor.getHtml());
          onChange(editor.getHtml());
        }}
        mode="default"
        style={{ height: '500px', overflowY: 'hidden' }}
      />
    </>
  );
};

export default EditorText;
