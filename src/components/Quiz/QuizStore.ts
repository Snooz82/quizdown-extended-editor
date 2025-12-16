import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface QuizResult {
  id: string;
  quizId: string;
  timestamp: string;
  results: {
    numberOfQuestions: number;
    solved: number;
    right: number;
    wrong: number;
  };
}

interface QuizState {
  quiz: QuizResult[];
  addQuizResult: (quizId: string, numberOfQuestions: number, solved: number, right: number, wrong: number) => string;
  getQuizResults: (id: string) => QuizResult[];
}

const useQuizStore = create<QuizState>()(
  persist(
    (set, get) => ({
      quiz: [],
      addQuizResult: (quizId, numberOfQuestions, solved, right, wrong) => {
        const state = get();
        const id = self.crypto.randomUUID();
        const timestamp = new Date().toISOString();
        set({
          quiz: [
            ...state.quiz,
            { id, quizId, timestamp, results: { numberOfQuestions, solved, right, wrong } },
          ],
        });
        return id;
      },
      getQuizResults: (quizId) => {
        const state = get();
        return state.quiz.filter((value) => value.quizId === quizId);
      },
    }),
    {
      name: 'quiz-results',
    }
  )
);

export default useQuizStore;
