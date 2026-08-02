import type { AppData } from "./app-schema.js";
import { SPRING_COURSE_WIKI_DOCUMENTS } from "./spring-course-seed.js";

const WIKI_SAMPLE_BOOK = {
  id: "economics",
  title: "경제 뉴스를 읽기 위한 기초 경제학",
  goal: "금리·물가·환율의 의미와 관계 이해하기",
  currentPageId: "economics-inflation",
  progress: 0,
  kind: "wiki" as const,
} satisfies AppData["books"][number];

function economicsDocument(
  id: string,
  title: string,
  sections: readonly (readonly [string, string])[],
): AppData["wikiDocuments"][number] {
  return {
    id,
    bookId: "economics",
    title,
    blocks: sections.flatMap(([heading, paragraph], index) => [
      { id: `${id}-heading-${index + 1}`, kind: "heading" as const, content: `## ${heading}` },
      { id: `${id}-paragraph-${index + 1}`, kind: "paragraph" as const, content: paragraph },
    ]),
  };
}

export const ECONOMICS_WIKI_DOCUMENTS: AppData["wikiDocuments"] = [
  economicsDocument("economics-chapter-01", "01. 경제를 바라보는 기본 관점", [
    ["이 장에서 배울 내용", "경제 활동과 시장, 가격이 서로 어떻게 연결되는지 살펴봅니다. 뉴스 속 숫자를 외우기 전에 누가 무엇을 선택하고 교환하는지 보는 관점을 익힙니다."],
  ]),
  economicsDocument("economics-01-1", "01-1. 경제 활동이란 무엇인가", [
    ["선택과 교환", "사람은 한정된 시간과 돈으로 무엇을 소비하고 생산할지 선택합니다. 가계의 소비, 기업의 생산, 정부의 지출처럼 자원을 선택하고 교환하는 모든 과정이 경제 활동입니다."],
    ["기회비용", "어떤 선택을 하면 포기한 대안 가운데 가장 가치가 큰 것이 기회비용입니다. 경제 뉴스를 읽을 때 정책의 효과뿐 아니라 그 선택으로 포기한 것도 함께 봐야 합니다."],
  ]),
  economicsDocument("economics-01-2", "01-2. 시장과 가격", [
    ["수요와 공급", "사려는 양과 팔려는 양이 만나는 곳이 시장입니다. 가격은 부족한 자원을 누구에게 얼마나 배분할지 알려 주는 신호로 작동합니다."],
    ["가격이 변하는 이유", "수요가 늘거나 공급이 줄면 가격은 오르는 방향으로 움직입니다. 반대로 수요가 줄거나 공급이 늘면 가격은 내려갈 가능성이 커집니다."],
  ]),
  economicsDocument("economics-chapter-02", "02. 물가와 인플레이션", [
    ["이 장에서 배울 내용", "개별 상품의 가격과 경제 전체의 물가를 구분하고, 인플레이션이 가계와 기업의 선택에 미치는 영향을 배웁니다."],
  ]),
  economicsDocument("economics-02-1", "02-1. 물가란 무엇인가", [
    ["가격과 물가", "가격은 한 상품의 값이고 물가는 여러 상품과 서비스 가격의 전반적인 수준입니다. 사과 가격 하나가 올랐다고 곧바로 물가 전체가 올랐다고 말할 수는 없습니다."],
    ["물가지수", "소비자물가지수는 가계가 자주 사는 품목의 가격 변화를 묶어 보여 줍니다. 기준 시점과 비교해 생활비가 어느 정도 달라졌는지 읽는 데 사용합니다."],
  ]),
  economicsDocument("economics-02-2", "02-2. 인플레이션은 왜 발생하는가", [
    ["수요 측 요인", "소비와 투자가 생산 능력보다 빠르게 늘면 상품을 사려는 힘이 강해져 가격이 오를 수 있습니다."],
    ["비용 측 요인", "원유, 원재료, 임금처럼 생산 비용이 오르면 기업이 판매 가격을 올릴 수 있습니다. 실제 인플레이션은 여러 원인이 겹쳐 나타나는 경우가 많습니다."],
  ]),
  economicsDocument("economics-02-3", "02-3. 물가가 생활에 미치는 영향", [
    ["구매력의 변화", "소득이 그대로인데 물가가 오르면 같은 돈으로 살 수 있는 양이 줄어듭니다. 이를 화폐의 구매력이 낮아졌다고 표현합니다."],
    ["사람마다 다른 체감", "자주 사는 품목과 소득 구조가 다르기 때문에 체감 물가도 다릅니다. 평균 물가지수와 내 생활비 변화를 함께 보는 것이 좋습니다."],
  ]),
  economicsDocument("economics-chapter-03", "03. 금리", [
    ["이 장에서 배울 내용", "금리를 돈의 가격으로 이해하고, 한국은행의 기준금리 결정이 예금·대출·소비·투자로 전달되는 과정을 살펴봅니다."],
  ]),
  economicsDocument("economics-03-1", "03-1. 금리는 돈의 가격이다", [
    ["현재의 돈과 미래의 돈", "금리는 돈을 빌려 쓰는 대가이자 돈의 사용을 미루고 맡긴 보상입니다. 원금에 대한 이자의 비율로 표시합니다."],
    ["위험과 기간", "일반적으로 갚지 못할 위험이 크거나 빌리는 기간이 길수록 더 높은 금리가 요구될 수 있습니다."],
  ]),
  economicsDocument("economics-inflation", "03-2. 기준금리", [
    ["기준금리란 무엇인가", "뉴스에서 ‘기준금리를 올렸다’는 표현을 자주 볼 수 있습니다. 기준금리는 중앙은행이 다른 금융기관과 거래할 때 기준이 되는 금리입니다. 한국에서는 한국은행 금융통화위원회가 정하며 여러 시장 금리의 출발점 역할을 합니다."],
    ["기준금리는 어떻게 결정될까", "한국은행 금융통화위원회는 물가, 성장, 고용, 금융 안정과 같은 지표를 함께 살핍니다. 한 지표만 보고 기계적으로 결정하지 않고 현재 경기와 앞으로의 위험을 비교합니다."],
    ["기준금리 변화가 전달되는 길", "기준금리가 바뀌면 금융기관의 자금 조달 조건이 달라지고 그 영향이 예금금리, 대출금리, 채권금리로 퍼집니다. 금리가 오르면 소비와 투자가 줄어 물가 상승 압력을 낮추는 방향으로 작용할 수 있습니다."],
  ]),
  economicsDocument("economics-03-3", "03-3. 금리와 소비·투자", [
    ["가계의 선택", "대출금리가 오르면 이자 부담이 커져 큰 소비를 미룰 수 있습니다. 예금 보상이 커지면 현재 소비보다 저축을 선택할 유인도 늘어납니다."],
    ["기업의 선택", "투자 수익이 자금 조달 비용보다 충분히 커야 투자가 이뤄집니다. 금리 상승은 일부 투자 계획을 늦추거나 축소하게 만들 수 있습니다."],
  ]),
  economicsDocument("economics-chapter-04", "04. 환율", [
    ["이 장에서 배울 내용", "서로 다른 나라의 돈을 바꾸는 비율이 무역, 물가, 금리와 어떤 관계를 맺는지 살펴봅니다."],
  ]),
  economicsDocument("economics-04-1", "04-1. 환율의 의미", [
    ["통화의 교환 비율", "환율은 한 나라 돈을 다른 나라 돈으로 바꾸는 비율입니다. 원·달러 환율이 오른다는 말은 보통 1달러를 사는 데 더 많은 원화가 필요하다는 뜻입니다."],
    ["수요와 공급", "외화를 사려는 수요와 팔려는 공급, 금리 차이와 경기 전망 등이 환율에 영향을 줍니다."],
  ]),
  economicsDocument("economics-04-2", "04-2. 환율과 수출입", [
    ["수입 가격", "원화 가치가 낮아지면 같은 달러 가격의 원유와 원재료를 사는 데 더 많은 원화가 들어 국내 물가에 상승 압력이 생길 수 있습니다."],
    ["수출 기업", "환율 상승이 모든 수출 기업에 같은 이익을 보장하지는 않습니다. 수입 원재료 비용과 해외 수요, 계약 통화까지 함께 살펴야 합니다."],
  ]),
  economicsDocument("economics-04-3", "04-3. 금리, 물가, 환율의 관계", [
    ["서로 연결된 변수", "금리, 물가, 환율은 한 방향으로만 움직이지 않습니다. 금리 변화는 자금 이동과 수요에 영향을 주고, 환율 변화는 수입 물가를 거쳐 국내 물가에 영향을 줄 수 있습니다."],
    ["뉴스 읽는 순서", "하나의 숫자만 보고 결론 내리기보다 변화의 원인, 전달 경로, 영향을 받는 주체를 차례로 확인하면 경제 뉴스를 더 정확하게 읽을 수 있습니다."],
  ]),
];

const SPRING_COURSE_WIKI = SPRING_COURSE_WIKI_DOCUMENTS as AppData["wikiDocuments"];

export function createSeedData(): AppData {
  return {
    schemaVersion: 1,
    books: [
      {
        id: "spring",
        title: "SpringBoot를 이용한 백엔드 서비스 만들기",
        goal: "Studymate의 Study·Todo·인증 API를 직접 구현하기",
        currentPageId: "spring-chapter-00",
        progress: 0,
        kind: "practice",
      },
      WIKI_SAMPLE_BOOK,
    ],
    wikiDocuments: [...SPRING_COURSE_WIKI, ...ECONOMICS_WIKI_DOCUMENTS],
    notes: [],
    recentLearning: [],
    navigation: {
      currentBookId: "spring",
      currentPageId: "spring-chapter-00",
      mode: "home",
      practiceStep: 1,
    },
    workspace: null,
    selectedFile: null,
    latestRunSummary: null,
    panelLayout: {
      navigationWidth: null,
      guideWidth: null,
      fileTreeWidth: null,
      terminalHeight: null,
    },
  };
}
