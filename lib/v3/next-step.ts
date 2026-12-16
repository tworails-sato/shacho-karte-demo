export const nextStepThemes={
  acquisition:"新しいお客さまとの接点を増やす",
  value:"既存のお客さまの単価を上げる",
  conversion:"商談の受注率を上げる",
  retention:"お客さまに長く続けてもらう",
  hiring:"採用",organization:"組織",
} as const;
export type NextStepTheme=keyof typeof nextStepThemes;
export type NextStep={theme:NextStepTheme|"funding";paragraphs:[string]|[string,string];emailSummary?:string};
export const themeLabel=(theme:NextStep["theme"])=>theme==="funding"?"調達":nextStepThemes[theme];
export const meetingOutcomes=["足元でやるべきこと","やらないと決めるべきこと"] as const;
export const paidProgramNote="※ご希望の方には、実行を一緒に進めるプログラム（有料）もご紹介しています。ご不要でしたら、その場でお断りいただいて大丈夫です。";
