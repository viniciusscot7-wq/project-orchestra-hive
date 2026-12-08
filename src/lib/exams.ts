// Concurso targets: the app knows each edital's subjects so plans, quizzes and
// flashcards can follow a real exam instead of a free-form topic.
export interface Exam {
  id: string;
  name: string;
  org: string;
  hint: string;
  subjects: string[];
}

export const EXAMS: Exam[] = [
  {
    id: "prf",
    name: "PRF",
    org: "Polícia Rodoviária Federal",
    hint: "Agente federal de polícia rodoviária",
    subjects: [
      "Língua Portuguesa",
      "Raciocínio Lógico-Matemático",
      "Noções de Informática",
      "Atualidades",
      "Legislação de Trânsito",
      "Direitos Humanos",
      "Física",
      "Noções de Direito Administrativo",
      "Noções de Direito Constitucional",
      "Noções de Direito Penal e Processual Penal",
    ],
  },
  {
    id: "pf",
    name: "PF",
    org: "Polícia Federal",
    hint: "Agente, escrivão ou papiloscopista",
    subjects: [
      "Língua Portuguesa",
      "Noções de Direito Constitucional",
      "Noções de Direito Administrativo",
      "Noções de Direito Penal e Processual Penal",
      "Legislação Especial",
      "Direitos Humanos",
      "Raciocínio Lógico",
      "Noções de Informática",
      "Contabilidade",
      "Atualidades e Geopolítica",
    ],
  },
  {
    id: "inss",
    name: "INSS",
    org: "Instituto Nacional do Seguro Social",
    hint: "Técnico do seguro social",
    subjects: [
      "Língua Portuguesa",
      "Raciocínio Lógico",
      "Noções de Direito Constitucional e Administrativo",
      "Ética no Serviço Público",
      "Regime Jurídico Único",
      "Legislação Previdenciária",
      "Seguridade Social",
      "Atendimento ao Público",
      "Noções de Informática",
    ],
  },
  {
    id: "trt",
    name: "TRT",
    org: "Tribunal Regional do Trabalho",
    hint: "Técnico judiciário",
    subjects: [
      "Língua Portuguesa",
      "Raciocínio Lógico-Matemático",
      "Noções de Direito Constitucional",
      "Noções de Direito Administrativo",
      "Noções de Direito do Trabalho",
      "Noções de Direito Processual do Trabalho",
      "Atendimento ao Público",
      "Noções de Informática",
    ],
  },
  {
    id: "enem",
    name: "ENEM",
    org: "Exame Nacional do Ensino Médio",
    hint: "Prova das quatro áreas + redação",
    subjects: [
      "Linguagens e Códigos",
      "Matemática",
      "Ciências Humanas",
      "Ciências da Natureza",
      "Redação",
    ],
  },
];

export const getExam = (id: string | null | undefined): Exam | null =>
  EXAMS.find((e) => e.id === id) ?? null;

export const ALL_SUBJECTS = "Todas as matérias do edital";
