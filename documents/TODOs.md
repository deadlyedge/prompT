# TODOs

- 如果没有workflow字段，不要显示底部的copy Workflow
- 点击about中的字段不应该复制，应该用浏览器打开链接
- 因为没有人会真的去复制steps/schedule/sampler等字段，有可能会复制seed。考虑将所有这些非prompt字段改为mini badge形式显示，可以依旧支持点击复制value。
- 尝试从prompt字段中读取生图模型等信息，添加fields让用户决定是否开启。
- 在fields/parameter中，将steps/sampler/seed等信息和上述模型信息等，统一成一个'生成参数'选项。