import { QuestionCard, VoiceOption } from './types';

export const INITIAL_QUESTIONS: QuestionCard[] = [
    { id: '1', text: '童年时期，哪一段回忆至今仍让你感到温暖？', category: 'past' },
    { id: '2', text: '如果能给五年前的自己写一封信，你会说什么？', category: 'past' },
    { id: '3', text: '你此刻紧抓不放的哪样东西，其实已经不再适合你了？', category: 'self' },
    { id: '4', text: '在什么时刻，你觉得自己最真实？', category: 'self' },
    { id: '5', text: '因为害怕，你曾经放弃了什么非常想做的事情？', category: 'self' },
    { id: '6', text: '在你的生命中，谁让你觉得“我被真正地看见了”？', category: 'relationships' },
    { id: '7', text: '抛开世俗的定义，你心中理想的“成功”是什么样子的？', category: 'career' },
    { id: '8', text: '如果你拥有一小时无限的勇气，你会去做什么？', category: 'future' },
    { id: '9', text: '有没有一个陌生人的微小善意，让你至今难忘？', category: 'past' },
    { id: '10', text: '你最喜欢自己性格中的哪一部分？', category: 'self' },
];

export const CATEGORY_LABELS: Record<string, string> = {
    self: '自我探索',
    relationships: '人际联结',
    career: '心之所向',
    past: '时光回溯',
    future: '未来期许'
};

export const VOICE_OPTIONS: VoiceOption[] = [
    {
        id: 'youth',
        name: '清澈少年',
        description: '如夏日柠檬汽水般清爽，幽默真诚，少年感满满。（推荐）',
        voiceName: 'Puck'
    },
    {
        id: 'radio',
        name: '深夜电台',
        description: '低沉磁性的嗓音，适合在失眠的夜晚静静聆听。',
        voiceName: 'Charon'
    },
    {
        id: 'sister',
        name: '知性姐姐',
        description: '优雅理智，像姐姐一样为你分析利弊，温柔坚定。',
        voiceName: 'Aoede'
    },
    {
        id: 'healer',
        name: '温柔治愈者',
        description: '如春风般和煦，母性光辉，给你无条件的包容。',
        voiceName: 'Kore'
    },
    {
        id: 'mentor',
        name: '智慧导师',
        description: '历经沧桑的智者，话语不多但直击灵魂。',
        voiceName: 'Fenrir'
    }
];