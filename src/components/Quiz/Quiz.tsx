import React, { Suspense } from 'react';

const QuizComponent = React.lazy(() => import('./QuizComponent'));

interface QuizLoaderProps {
  name: string;
  question?: string;
  src?: string;
  reloadKey?: string | number;
  theme?: 'light' | 'dark';
}

export default function QuizLoader({ name, question, src, reloadKey, theme }: QuizLoaderProps) {
  if (typeof window === 'undefined') return null;

  return (
    <Suspense fallback={<div>Loading Quiz...</div>}>
      <QuizComponent name={name} question={question} src={src} reloadKey={reloadKey} theme={theme} />
    </Suspense>
  );
}
