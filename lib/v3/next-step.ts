export const nextStepThemes={
  acquisition:"新しいお客さまとの接点を増やす",
  value:"既存のお客さまの単価を上げる",
  conversion:"商談の受注率を上げる",
  retention:"お客さまに長く続けてもらう",
  hiring:"採用",organization:"組織",funding:"調達",
} as const;
export type NextStepTheme=keyof typeof nextStepThemes;
export type NextStep={theme:NextStepTheme;paragraphs:[string,string]};
