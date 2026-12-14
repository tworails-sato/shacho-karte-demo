export const kinds={principle:"経営哲学",core:"中核実学",auxiliary:"補助実学",case:"事例"} as const;
export const states={draft:"下書き",active:"有効",inactive:"無効"} as const;
export const knowledgeLabels={originalInsight:"原知見",hypothesis:"発生仮説",detection:"検知条件",counterEvidence:"反証条件",limitations:"適用限界",prescription:"判断・取り組みの提案"} as const;
export const caseLabels={category:"カテゴリー",attributes:"企業属性",challenge:"直面した課題",assumed:"当初考えた原因",confirmed:"確認された原因",failed:"うまくいかなかった取り組み",action:"実際の取り組み",outcome:"結果",change:"売上・利益・組織の変化",period:"期間",limits:"応用条件・注意点",lesson:"学び",source:"情報源",heard:"聞き取り日",publicChallenge:"診断掲載用：課題（匿名）",publicAction:"診断掲載用：取り組み（匿名）",publicOutcome:"診断掲載用：結果（匿名）",publicLimits:"診断掲載用：注意点（匿名）"} as const;
export type Entry={id:string;revision:number;kind:keyof typeof kinds;status:keyof typeof states;fields:Record<string,string>;created_at?:string};
