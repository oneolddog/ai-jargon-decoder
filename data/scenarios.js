/**
 * AI 方案选型对比器 — 独立数据文件（实战决策模拟器）
 *
 * 扩充指南：
 * 1. AI_SOLUTIONS：五大主流方案的全景对比矩阵数据（用于横向对比表）。
 * 2. AI_SCENARIOS：真实业务场景闯关题库，直接往数组末尾追加新对象即可自动渲染。
 * 3. relatedConceptIds 必须对应 data/concepts.js 中真实存在的词条 id，点击后将直达该词条详情抽屉。
 */

window.AI_SOLUTIONS = [
  {
    id: 'prompt',
    name: '纯提示词',
    english: 'Prompting',
    conceptId: 'prompt-engineering',
    accent: 'indigo',
    positioning: '零开发、动嘴把需求讲透，立等可取',
    costLevel: '低',
    costDetail: '几乎 0 开发费，只花极少聊天/API 钱',
    difficulty: '小白',
    hallucinationLevel: '弱',
    hallucinationDetail: '没外部资料兜底，冷门事实仍可能瞎编',
    knowledgeUpdate: '极方便（每次提问随手粘贴最新内容）',
    bestFor: '临时润色邮件、头脑风暴、单篇文档总结、写一次性小脚本',
    biggestPitfall: '需求一复杂或资料一多就塞不下窗口，且每次输出格式容易漂移不稳定'
  },
  {
    id: 'workflow',
    name: '工作流',
    english: 'AI Workflow',
    conceptId: 'workflow',
    accent: 'teal',
    positioning: '画死标准流水线，把 AI 嵌进固定步骤里稳步交活',
    costLevel: '低~中',
    costDetail: '低代码工具几天就能搭好，单次跑起来很省 Token',
    difficulty: '进阶',
    hallucinationLevel: '较强',
    hallucinationDetail: '靠代码校验、固定模板和人工审批卡死关键节点',
    knowledgeUpdate: '较方便（改节点配置或接外部 API 即生效）',
    bestFor: '定时日报/周报、发票识图入账、标准化多步审核、批量内容流水线',
    biggestPitfall: '只能按提前画好的路线走，遇到剧本外的突发奇葩需求容易卡壳'
  },
  {
    id: 'rag',
    name: 'RAG 知识库',
    english: 'Retrieval-Augmented Generation',
    conceptId: 'rag',
    accent: 'amber',
    positioning: '给 AI 配一本随时可翻的私有参考书，先查后答',
    costLevel: '中',
    costDetail: '需建文档解析与检索库，但远比训练模型便宜',
    difficulty: '进阶',
    hallucinationLevel: '极强',
    hallucinationDetail: '严格基于检索出的原文作答，还能附带页码出处',
    knowledgeUpdate: '极方便（删旧文档传新文档，分钟级生效）',
    bestFor: '公司制度/合同问答、产品客服知识库、培训资料/个人笔记答疑',
    biggestPitfall: '“翻书手艺”不过关（表格切碎、检索漏页），拿错原文 AI 照样答偏'
  },
  {
    id: 'fine-tuning',
    name: '微调模型',
    english: 'Fine-tuning (SFT / LoRA)',
    conceptId: 'fine-tuning',
    accent: 'violet',
    positioning: '拿海量样板给 AI 做岗前专训，把腔调和手艺刻进脑子',
    costLevel: '高',
    costDetail: '清洗高质量数据 + 租卡训练 + 私有部署维护，花钱费时',
    difficulty: '硬核',
    hallucinationLevel: '弱~中',
    hallucinationDetail: '擅长固化格式与文风，但靠它死背新事实依然会编造',
    knowledgeUpdate: '很麻烦（知识变了得重新攒数据、再训再部署）',
    bestFor: '固化品牌独特文风、垂类专有缩写习惯、把旗舰能力蒸馏进小模型降本',
    biggestPitfall: '拿微调去硬背天天变动的报价/制度，钱花了一大堆，上线三天就过时'
  },
  {
    id: 'agent',
    name: 'Agent 智能体',
    english: 'AI Agent',
    conceptId: 'agent',
    accent: 'rose',
    positioning: '只给最终目标，让 AI 自己拆步骤、调工具、试错直到办成',
    costLevel: '中~高',
    costDetail: '多轮思考+反复调工具，Token 消耗和延迟往往成倍飙升',
    difficulty: '硬核',
    hallucinationLevel: '中~强',
    hallucinationDetail: '能查实时工具核验事实，但自主规划若失控也可能乱操作',
    knowledgeUpdate: '极方便（实时联网或调最新业务 API 获取动态信息）',
    bestFor: '跨系统查天气订票发邮件、复杂代码排障修复、开放式深度调研',
    biggestPitfall: '容易陷入死循环狂烧钱；若没加权限隔离和人工确认，可能误删数据或乱发消息'
  }
];

window.AI_SCENARIOS = [
  {
    id: 'confidential-contracts',
    title: '500 份保密合同与最新制度随时问答',
    tag: '企业知识库',
    budgetHint: '预算有限 · 要求有出处 · 制度常更新',
    description:
      '你们公司攒了 500 份历史保密合同和员工报销制度，法务和销售每天都要翻来翻去查条款。老板要求：员工提问后 AI 必须按最新文件准确回答、给出原文第几页，绝不能胡编，而且下周制度改了要能立刻生效。你首选哪个方案？',
    bestOptionId: 'rag',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '直接把 500 份合同全粘进聊天框提问',
        whyNot:
          '硬伤太明显：500 份合同动辄几百万字，远超普通上下文窗口；就算塞进去，每次问一句话都要烧巨额输入 Token 费，且中段条款极易出现“大海捞针”漏看！'
      },
      {
        id: 'rag',
        solutionTag: 'RAG 知识库',
        label: '搭建 RAG 私有知识库（先精准翻条款，再带页码作答）',
        whyNot: ''
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调模型',
        label: '拿这 500 份合同做大模型微调，让 AI 全背进脑子里',
        whyNot:
          '典型花冤枉钱的坑！微调教的是“说话手感”不是“精准背书”，背进去照样会产生幻觉编条款；而且下周报销制度一改，你还得重新花钱费时再训一遍，根本跟不上变化。'
      },
      {
        id: 'agent',
        solutionTag: 'Agent 智能体',
        label: '开发一个全自主多智能体，每次自己决定去哪搜',
        whyNot:
          '杀鸡用牛刀！核心痛点只是“精准查内部文档”，没必要上复杂自由规划的 Agent——多轮来回思考不仅响应慢，还白白多烧好几倍 Token 费。'
      }
    ],
    verdictSummary:
      '海量私有文档 + 严禁乱编 + 附带出处 + 经常更新，这是给「RAG 知识库」量身定做的教科书级场景！花小钱把文档做好切片、表格解析和“向量+关键词混合检索”，就能稳稳跑出极高准确率。',
    costTip: '算账视角：RAG 每次只把搜出来的 3~5 段核心条款发给大模型，单次查询只需几厘钱，更新制度只要替换单个 PDF 文件，几分钟就全员生效。',
    relatedConceptIds: ['rag', 'embedding', 'hallucination', 'needle-in-haystack']
  },
  {
    id: 'weekly-report-pipeline',
    title: '严格按公司死板模板批量生成 20 份周报',
    tag: '重复流水线',
    budgetHint: '每周五固定跑 · 零格式容错 · 要省钱稳定',
    description:
      '运营部每周五下午都要把 20 个业务线的 Excel 销售表、Jira 进度抓过来，按老板规定的极严苛 5 段固定格式生成 20 份部门周报，核对数字零误差后再自动发到对应群里。最稳最省心的方案是？',
    bestOptionId: 'workflow',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '让运营同事每周五手动复制粘贴 20 次给聊天框写',
        whyNot:
          '纯人工搬砖！20 份来回复制粘贴极易贴错数据，且每次在聊天框里手敲提示词，输出格式时好时坏，压根没有实现自动化提效。'
      },
      {
        id: 'workflow',
        solutionTag: '工作流 (Workflow)',
        label: '搭一条固定 AI 工作流（代码抓数算账 → AI 填固定模板 → 自动推送）',
        whyNot: ''
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调模型',
        label: '专门微调一个“周报专用大模型”',
        whyNot:
          '大炮打蚊子！写周报根本不需要改模型底层权重，拿好提示词模板 + 低温输出就能写得很规范；微调既解决不了抓 Excel 和发群消息，还白白烧掉几万块训练费。'
      },
      {
        id: 'agent',
        solutionTag: 'Agent 智能体',
        label: '放一个完全自由的自主 Agent，每周五自己琢磨怎么拼周报',
        whyNot:
          '太不稳定！周报流程每周一模一样、数字和格式要求极死板，让 Agent 自由发挥不仅可能擅自改排版、算错百分比，还会多跑很多无效思考步骤浪费钱。'
      }
    ],
    verdictSummary:
      '流程固定、每周重复、追求稳如老狗的业务，闭眼选「工作流 (Workflow)」！把抓表、求和算同比这种确定性活交给代码节点（100% 精准零幻觉），只把“总结文字”交给低温大模型节点，最后自动推送。',
    costTip: '算账视角：用 Dify / n8n / Coze 一两天就能搭通，每周跑 20 份周报的 API 费用不到 1 块钱，却直接省下整个团队每周半天的加班时间！',
    relatedConceptIds: ['workflow', 'ai-adoption-funnel', 'temperature', 'prompt-engineering']
  },
  {
    id: 'brand-tone-copywriter',
    title: '打造懂品牌“独特毒舌幽默腔调”的专属客服与文案',
    tag: '风格固化',
    budgetHint: '长期高频使用 · 极吃品牌腔调 · 希望用小模型降本',
    description:
      '你们是一家网红潮牌，积累了过去三年 5000 条点赞超高的金牌客服神回复和爆款文案，风格极其独特（带点京片子幽默又不失礼貌）。现在想做一个每天回复 5 万次的专属 AI，既要骨子里透出这股独特腔调，又想用便宜小模型把单次成本打下来。选哪个？',
    bestOptionId: 'fine-tuning',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '每次对话都在提示词里塞进 50 条优秀话术示例硬教',
        whyNot:
          '太烧钱且容易学不像！每天 5 万次调用，每次都附带几千字长示例，一个月光输入 Token 费就能烧掉一大笔；而且小模型看太多示例仍容易串味，回到“AI 客服播音腔”。'
      },
      {
        id: 'rag',
        solutionTag: 'RAG 知识库',
        label: '只靠 RAG 搜历史神回复让小模型照抄改写',
        whyNot:
          '治标不治本！RAG 擅长“查准确事实（比如商品尺码和运费）”，但没法把一种微妙的说话腔调和幽默分寸感刻进小模型骨子里，生搬硬套很容易显得生硬尴尬。'
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调模型',
        label: '拿清洗好的 5000 条金牌语料对轻量模型做微调（LoRA/SFT）',
        whyNot: ''
      },
      {
        id: 'agent',
        solutionTag: 'Agent 智能体',
        label: '堆一个会调十几个工具的复杂 Agent',
        whyNot:
          '答非所问！你的核心诉求是“骨子里的说话味道 + 压低高频单次成本”，堆复杂 Agent 只会让回复又慢又贵，跟练出品牌语感毫无关系。'
      }
    ],
    verdictSummary:
      '你有几千条现成高质量历史样板 + 要固化独特腔调 + 日调用量巨大想用小模型省钱——这正是「微调 (Fine-tuning)」最值钱的主场！微调完，小模型哪怕只给极短提示词，张口就是你们家那股味儿。（当然，实时查订单库存仍可搭配 RAG/工具。）',
    costTip: '算账视角：用 LoRA 微调一个 7B/14B 开源小模型一次性算力只要几百到几千元，但每天 5 万次调用省下的长提示词和旗舰模型差价，一两个月就回本！',
    relatedConceptIds: ['fine-tuning', 'distillation', 'latency-vs-cost', 'rag']
  },
  {
    id: 'travel-assistant-agent',
    title: '一句话自动“查天气 + 比机票 + 订酒店 + 发日程邮件”',
    tag: '跨系统自主干活',
    budgetHint: '步骤不固定 · 需看情况临时调整 · 接多外部工具',
    description:
      '老板经常在高铁上发一句语音：“下周二我要去成都见李总，看下那边下不下雨，帮我挑一班不早于 9 点的便宜直飞，订一家离高新区近的酒店发我确认，顺便给李总发邮件约周二下午三点见面。”每趟出差突发状况都不同（航班售罄、下雨改行程等）。该上什么架构？',
    bestOptionId: 'agent',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '直接把这句话发给纯聊天大模型',
        whyNot:
          '纯聊天模型手脚被绑在密室里，既查不到下周二实时天气和机票余票，也发不了真实邮件，顶多给你编一份看起来很美的“假航班表”！'
      },
      {
        id: 'rag',
        solutionTag: 'RAG 知识库',
        label: '给大模型挂一个历史出差攻略 PDF 知识库',
        whyNot:
          '静态知识库查不到实时变动的航班余票和天气，更没法帮你真的调用日历和邮箱接口把邮件发出去。'
      },
      {
        id: 'workflow',
        solutionTag: '固定工作流',
        label: '写死一条“查天气→订9点航班→发邮件”的僵硬单向流水线',
        whyNot:
          '太僵硬，遇到变化就卡死！如果 9 点直飞卖完了要改高铁、或者老板临时说“下雨就改线上会议”、或者李总日历冲突，写死的流水线没法像真人助理一样动态绕路协商。'
      },
      {
        id: 'agent',
        solutionTag: 'Agent 智能体',
        label: '打造 AI Agent（接天气/机票/日历/邮件 MCP 工具 + 付款发信前弹人工确认）',
        whyNot: ''
      }
    ],
    verdictSummary:
      '目标开放、要跨多个实时外部系统、且中途需要根据查询结果动态调整策略——这就是「Agent 智能体」真正大展身手的舞台！通过 Function Calling / MCP 接上工具，同时记住在“真付款”和“对外发邮件”前强制加人工一键确认闸门。',
    costTip: '算账视角：这类高价值个人助理任务每天就跑几次，多花几毛钱 Token 换老板省下半小时琐事极其划算，重点投入应该放在工具权限安全与确认体验上！',
    relatedConceptIds: ['agent', 'mcp', 'function-calling', 'prompt-injection']
  },
  {
    id: 'training-video-qa',
    title: '把 300 小时内部培训视频变成“带时间点”的答疑助手',
    tag: '音视频知识沉淀',
    budgetHint: '视频素材庞大 · 新员工常问重复问题 · 要能跳回原片段',
    description:
      '公司十年来录了 300 小时的老专家实操培训录像，全躺在网盘吃灰。新员工一遇到难题就抓着老员工问，老员工烦透了。你想做一个答疑助手：新员工一问“设备报警 E04 怎么排障”，AI 立刻给步骤，并附上“详见《第12讲》第 24 分 10 秒”。最靠谱省钱的架构是？',
    bestOptionId: 'rag',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯多模态直传',
        label: '每次新员工提问，都把 300 小时视频直接丢进多模态对话框让 AI 现看',
        whyNot:
          '完全跑不通且天价！300 小时视频压根塞不进上下文窗口，就算能塞进去，每次问答都重看 300 小时视频的算力账单会把公司吃破产，等答案得等到天荒地老。'
      },
      {
        id: 'rag',
        solutionTag: 'ASR 转写 + RAG 知识库',
        label: '离线用 ASR 把视频全转成带时间戳的文字切片，建成 RAG 知识库秒搜答疑',
        whyNot: ''
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调模型',
        label: '拿这 300 小时视频去微调一个私有视频大模型',
        whyNot:
          '训练视频大模型算力开销极其恐怖，而且就算训完了，模型也没法精准告诉你“答案出在第 12 讲的 24 分 10 秒”，更别提以后每多录一节新课还得重训！'
      },
      {
        id: 'agent',
        solutionTag: '纯自主 Agent',
        label: '让 Agent 自己去网盘一个个点开 MP4 文件拖动进度条肉眼找',
        whyNot:
          '效率低到离谱！放着现成的索引不建，每次提问都要重新打开几百个视频盲找，响应延迟会直接劝退所有新员工。'
      }
    ],
    verdictSummary:
      '超经典的工程降维打击：「离线 ASR 语音转文字（保留时间戳）+ 关键PPT画面 VLM 摘要 → 存入 RAG 知识库」！一次性花几十块钱转完 300 小时视频，以后新员工 1 秒就能精准搜出排查步骤并直跳原视频对应秒数！',
    costTip: '算账视角：把昂贵的“实时看视频”降维成一次性的“离线转文字 + 极廉价文本 RAG 检索”，成本直接砍掉 99%，还能顺带产出全套文字版培训手册！',
    relatedConceptIds: ['rag', 'asr-tts', 'vlm', 'embedding']
  },
  {
    id: 'offline-code-assistant',
    title: '涉密内网：完全物理断网的本地代码审查助手',
    tag: '绝对隐私与本地化',
    budgetHint: '严禁联网出内网 · 涉核心源码 · 已有内网 GPU 服务器',
    description:
      '你负责一家核心金融机构/军工研发院的提效项目，研发机房完全物理断网，安全铁律规定“一行核心业务代码都绝不能离开内网”。你想给 80 名程序员搭一个既懂通用编程、又能查公司内部老框架源码的 AI 编程助手。怎么选型？',
    bestOptionId: 'local-rag',
    options: [
      {
        id: 'prompt',
        solutionTag: '公共云端 API',
        label: '想办法拉根专线连国外最强闭源大模型网页版',
        whyNot:
          '直接触碰合规生死红线！不仅违反物理断网安全规定，把金融/军工核心源码传给外部公网服务器一旦被审计查出，轻则项目叫停、重则追究法律责任。'
      },
      {
        id: 'local-rag',
        solutionTag: '本地开源模型 + 内网 RAG',
        label: '内网私有部署开源代码模型（合理量化），再配合内网 RAG 索引内部框架文档',
        whyNot: ''
      },
      {
        id: 'fine-tuning',
        solutionTag: '只靠云端微调',
        label: '把内部源码打包寄给云厂商微调一个专属闭源模型',
        whyNot:
          '照样违背“源码绝不出内网”的铁律，而且公司内部代码库天天有人提交新代码，靠微调根本跟不上每天的代码变更。'
      },
      {
        id: 'agent',
        solutionTag: '公网搜索 Agent',
        label: '部署一个依赖实时联网查 StackOverflow 的云端 Agent',
        whyNot:
          '物理断网环境下压根连不上外网，依赖公网搜索的 Agent 上线第一秒就会报错瘫痪！'
      }
    ],
    verdictSummary:
      '“数据绝不出内网”是硬性一票否决条件！标准解法是「开源权重模型内网私有化部署（如 Qwen-Coder / DeepSeek 量化版）+ 内网代码 RAG 检索」。代码物理不出机房，既守住安全底线，又能靠 RAG 实时跟上内部代码仓库更新。',
    costTip: '算账视角：80 人共享内网推理服务器，用 vLLM + 4-bit/FP8 量化或 MoE 架构，几张消费级/企业级大显存卡就能流畅扛住并发，一次投入长期零边际 Token 费！',
    relatedConceptIds: ['api-vs-local', 'open-vs-closed', 'data-privacy-compliance', 'quantization']
  },
  {
    id: 'quick-email-rewrite',
    title: '临时救火：半小时把 10 封客户邮件改得体面专业',
    tag: '反过度设计',
    budgetHint: '一次性临时需求 · 零预算 · 半小时就要交差',
    description:
      '下午两点要给 10 位难缠的海外大客户回邮件解释交期延误，老板让你半小时内把 10 封中文草稿润色成地道、诚恳又不卑微的商务英文邮件。以后这种突发公关邮件一年也遇不到两次。你会怎么做？',
    bestOptionId: 'prompt',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '写一条高水准结构化提示词（明确身份、语气、底线），在聊天框里 10 分钟逐封润色完人工复核发送',
        whyNot: ''
      },
      {
        id: 'workflow',
        solutionTag: '工作流 (Workflow)',
        label: '先花三天用低代码平台搭一套自动读邮箱、调 API、自动回信的流水线',
        whyNot:
          '典型“为了喝口醋先花三天盖醋厂”！半小时就要交差的一次性低频任务，等你把流水线调通，客户早就跑光了，而且公关危机邮件必须人眼把关不能全自动瞎发。'
      },
      {
        id: 'rag',
        solutionTag: 'RAG 知识库',
        label: '把公司过去五年的所有往来邮件导入向量数据库建知识库',
        whyNot:
          '完全没必要！你手里已经拿着现成的 10 封中文草稿了，直接贴给大模型改写就行，建向量库纯属拖延时间。'
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调模型',
        label: '收集 1000 封商务英文邮件微调一个专属道歉模型',
        whyNot:
          '花几万块、等一周去解决一个免费聊天框 10 分钟就能完美搞定的事，属于最典型的 AI 选型过度设计！'
      }
    ],
    verdictSummary:
      '老司机第一铁律：能用「纯提示词」10 分钟花 0 块钱漂亮解决的一次性/低频活，千万别炫技上复杂架构！把“背景 + 客户情绪 + 谈判底线 + 字数语气”写进 Prompt，再亲眼扫一遍把关，就是最快最稳的赢家。',
    costTip: '算账视角：真正的架构高手不是“把所有最酷的技术全堆上”，而是永远先问一句：“这事儿纯提示词能不能 5 分钟搞定？”',
    relatedConceptIds: ['prompt', 'prompt-engineering', 'ai-adoption-funnel', 'latency-vs-cost']
  },
  {
    id: 'invoice-audit-flow',
    title: '财务每天审核 200 张格式各异的发票并按金额分流审批',
    tag: '视觉 + 确定性风控',
    budgetHint: '每天固定 200 张 · 金额不能错 1 分钱 · 超 1 万必须经理签字',
    description:
      '财务部每天收到 200 张供应商发来的歪斜拍照发票和手写送货单，需要把税号、金额提取出来，核对“单价×数量”是否等于总价；1 万元以下自动入账，超过 1 万元必须发钉钉给财务总监点同意。怎么设计最稳？',
    bestOptionId: 'workflow',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯聊天框识图',
        label: '让会计每天手动往聊天框拖 200 张图，再人工复制回财务软件',
        whyNot:
          '还是纯苦力活！不仅每天拖 200 次图手要废，而且大语言模型直接心算“单价×数量”偶尔会算错小数点，财务数据出 1 分钱偏差都是大事故！'
      },
      {
        id: 'workflow',
        solutionTag: '工作流 + VLM + 代码校验',
        label: '搭确定性工作流：VLM 读图输出 JSON → 传统代码精确验算金额 → 条件分支（>1万走人工审批）→ 入账',
        whyNot: ''
      },
      {
        id: 'fine-tuning',
        solutionTag: '微调纯文本模型',
        label: '拿历史财务账本去微调一个纯文本大模型',
        whyNot:
          '纯文本模型压根看不见发票照片，而且靠微调也没法保证 100% 精准的财务加减乘除和审批流跳转。'
      },
      {
        id: 'agent',
        solutionTag: '全自主无约束 Agent',
        label: '把公司银行付款权限全交给自主 Agent，让它自己看着办决定批不批',
        whyNot:
          '财务风控大忌！涉及真金白银和硬性审批红线（>1 万必须人审），绝不能交给概率性的自主 Agent 凭心情判断，必须用写死的条件分支卡死！'
      }
    ],
    verdictSummary:
      '企业级 AI 落地的黄金范式：「工作流主干 + 视觉模型（VLM）看非标单据 + 死代码做精确算账和金额分流」！AI 干最擅长的“看懂歪斜手写图”，传统代码干最擅长的“精确算钱和锁死审批红线”，强强联手零翻车！',
    costTip: '算账视角：用轻量级 VLM 做单据提取，200 张发票每天的 API 成本只有几块钱，却能让财务每天省出 3~4 小时机械录单时间。',
    relatedConceptIds: ['workflow', 'vlm', 'ai-adoption-funnel', 'hallucination']
  },
  {
    id: 'realtime-order-support',
    title: '电商智能客服：能查实时物流、遇破损自动查政策并申请补发',
    tag: '实时业务闭环',
    budgetHint: '问题千奇百怪 · 需查实时订单系统 · 需按情况调用不同接口',
    description:
      '你的电商客服每天面对五花八门的买家提问：有的问“我买的杯子到哪了”，有的发来一张碎杯子照片要求“帮我把 3 号订单改地址补发一个”。不同买家诉求路径完全不同，需要查实时订单库、看懂破损照片、核对售后规则并生成补发工单。选什么架构？',
    bestOptionId: 'agent',
    options: [
      {
        id: 'prompt',
        solutionTag: '纯提示词',
        label: '只写一段很长的客服话术提示词放进对话框',
        whyNot:
          '只能车轱辘话安抚情绪（“亲亲不好意思呢”），既查不到真实物流进度，也建不了补发工单，买家急得直接投诉转人工！'
      },
      {
        id: 'rag',
        solutionTag: '纯静态 RAG',
        label: '只把《售后退款政策手册》做成 RAG 知识库',
        whyNot:
          '只能背出“杯子碎了可以补发”这条规定，但动不了手——没法实时去数据库查这个买家的订单号、物流状态，也没法替他提交补发工单。'
      },
      {
        id: 'fine-tuning',
        solutionTag: '纯微调模型',
        label: '拿十万条历史客服记录微调一个模型',
        whyNot:
          '微调出来的模型话术再像真人，本质依然被关在密室里，看不到今天刚下的实时订单和快递物流轨迹，更干不了修改地址的活！'
      },
      {
        id: 'agent',
        solutionTag: 'Agent 智能体（工具调用 + RAG）',
        label: '以 Agent 为大脑：挂接订单查询/工单接口（Function Calling/MCP）+ 售后政策 RAG，高额退款转人工复核',
        whyNot: ''
      }
    ],
    verdictSummary:
      '面对千变万化的用户意图、需要按情况灵活决定“查物流 / 看破损图 / 查售后规则 / 建补发工单”的组合动作，必须上「Agent 智能体 + 工具调用 + RAG」组合拳，并在大额退款或改敏感信息前加风控护栏！',
    costTip: '算账视角：用“大小模型分级路由”——80% 简单查物流意图用极速便宜小模型调接口秒回，只把复杂扯皮纠纷切给旗舰模型处理，成本直接腰斩！',
    relatedConceptIds: ['agent', 'function-calling', 'rag', 'latency-vs-cost']
  },
  {
    id: 'medical-shorthand-small-model',
    title: '让轻量小模型学会“三甲医院科室专有缩写”并压低 80% 推理费',
    tag: '垂类提速降本',
    budgetHint: '每天 50 万次调用 · 极度要求毫秒响应 · 已有海量脱敏标注病历',
    description:
      '一家医疗信息化公司每天要把 50 万条医生口述的杂乱科室简写，毫秒级转成严格符合国家标准的 ICD 疾病编码和结构化病历 JSON。现在用昂贵旗舰云端 API 效果很好，但每月账单高达几十万且延迟偏高，公司手里已经攒了 3 万条经过旗舰模型生成+专家复核的脱敏标准样例。怎么破局？',
    bestOptionId: 'fine-tuning',
    options: [
      {
        id: 'prompt',
        solutionTag: '继续给旗舰模型堆长提示词',
        label: '在昂贵旗舰模型上把提示词越写越长，塞进所有科室缩写表',
        whyNot:
          '越改越贵越慢！50 万次/天的海量调用下，旗舰大模型本身单价就贵，塞超长提示词不仅账单直接爆炸，首字延迟也根本压不到毫秒级。'
      },
      {
        id: 'rag',
        solutionTag: '只靠 RAG 检索病历范本',
        label: '每次转换前先去向量库搜 10 条历史病历再喂给大模型',
        whyNot:
          '多了一步检索延迟不说，把 10 条长病历塞进上下文只会进一步推高每次 Token 成本，治不了“太贵太慢”的核心病根。'
      },
      {
        id: 'fine-tuning',
        solutionTag: '蒸馏 + 微调轻量专用小模型',
        label: '用这 3 万条“旗舰产出+专家审核”的高质量脱敏数据，蒸馏微调一个 7B/8B 轻量小模型专职干这一个活',
        whyNot: ''
      },
      {
        id: 'agent',
        solutionTag: '多智能体协作讨论',
        label: '让 3 个 AI Agent 开会辩论 5 轮再定下每一条疾病编码',
        whyNot:
          '反方向狂奔！开会辩论会让每条病历的耗时和费用暴涨 10 倍，50 万条并发直接把服务器和预算双双干穿！'
      }
    ],
    verdictSummary:
      '大流量、单一垂直高确定任务、手里已有几万条“大佬产出的黄金样本”——这是工业界最赚钱的降本绝活：「蒸馏 + 微调轻量专用小模型」！把昂贵旗舰老师在这件事上的专长全部教给 7B 小徒弟，效果几乎持平，速度暴涨 5 倍，成本直降 80%+！',
    costTip: '算账视角：记住这条终极商业路径——“先用贵模型快速跑通验证并攒黄金数据 → 流量大了立刻蒸馏微调成便宜小模型收割利润！”',
    relatedConceptIds: ['fine-tuning', 'distillation', 'latency-vs-cost', 'quantization']
  }
];
