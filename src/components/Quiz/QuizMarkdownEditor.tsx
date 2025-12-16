import React, { Suspense, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, forwardRef } from 'react';
import type { editor as MonacoEditorNS } from 'monaco-editor';

const MonacoEditor = React.lazy(() => import('@monaco-editor/react'));

type Status = 'loading' | 'ready' | 'saving' | 'error';

interface QuizMarkdownEditorProps {
  fileName: string;
  height?: number | string;
  onSaved?: () => void;
  theme?: 'light' | 'dark';
}

export interface QuizMarkdownEditorHandle {
  save: () => void;
  appendQuestion: (template: string) => void;
}

function QuizMarkdownEditorInner({ fileName, height = '520px', onSaved, theme = 'light' }: QuizMarkdownEditorProps, ref: React.Ref<QuizMarkdownEditorHandle>) {
  const [value, setValue] = useState('');
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  const latestValue = useRef('');
  const apiUrl = `/__quiz-editor/quizzes/${fileName}`;
  const savingRef = useRef(false);
  const editorRef = useRef<MonacoEditorNS.IStandaloneCodeEditor | null>(null);
  const monacoRef = useRef<typeof import('monaco-editor') | null>(null);
  const monacoTheme = useMemo(() => (theme === 'dark' ? 'github-dark' : 'github-light'), [theme]);

  const resolveCssVar = useCallback((name: string, fallback: string) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return fallback;
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return value || fallback;
  }, []);

  const getMonacoColors = useCallback(() => {
    const secondary = resolveCssVar('--quizdown-color-secondary', '#f5f7fb');
    return {
      'editor.background': secondary,
      'editorGutter.background': secondary,
    } as Record<string, string>;
  }, [resolveCssVar]);

  useEffect(() => {
    setStatus('loading');
    setValue('');
    fetch(apiUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${fileName}: ${res.status}`);
        return res.text();
      })
      .then((text) => {
        setValue(text);
        latestValue.current = text;
        setStatus('ready');
        setError(null);
      })
      .catch((err) => {
        setStatus('error');
        setError(err?.message || 'Unable to load file');
      });
  }, [apiUrl, fileName]);

  const handleSave = useCallback(async () => {
    if (savingRef.current) return;
    setStatus('saving');
    savingRef.current = true;
    try {
      const res = await fetch(apiUrl, {
        method: 'PUT',
        headers: { 'content-type': 'text/plain; charset=utf-8' },
        body: latestValue.current,
      });
      if (!res.ok) throw new Error(`Save failed: ${res.status}`);
      setStatus('ready');
      onSaved?.();
    } catch (err: any) {
      setStatus('error');
      setError(err?.message || 'Save failed');
    }
    savingRef.current = false;
  }, [apiUrl, onSaved]);

  const handleChange = useCallback((nextValue: string | undefined) => {
    const next = nextValue ?? '';
    latestValue.current = next;
    setValue(next);
  }, []);

  const handleMount = useCallback(
    (editor: MonacoEditorNS.IStandaloneCodeEditor, monaco: typeof import('monaco-editor')) => {
      monacoRef.current = monaco;
      const colors = getMonacoColors();
      monaco.editor.defineTheme('github-light', {
        base: 'vs',
        inherit: true,
        rules: [],
        colors,
      });
      monaco.editor.defineTheme('github-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors,
      });
      monaco.editor.setTheme(monacoTheme);
      editorRef.current = editor;
      editor.focus();
    },
    [getMonacoColors, monacoTheme]
  );

  const handleBeforeMount = useCallback((monaco: typeof import('monaco-editor')) => {
    const colors = getMonacoColors();
    monaco.editor.defineTheme('github-light', {
      base: 'vs',
      inherit: true,
      rules: [],
      colors,
    });
    monaco.editor.defineTheme('github-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors,
    });
  }, [getMonacoColors]);

  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    const raf = requestAnimationFrame(() => {
      const colors = getMonacoColors();
      monaco.editor.defineTheme('github-light', {
        base: 'vs',
        inherit: true,
        rules: [],
        colors,
      });
      monaco.editor.defineTheme('github-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [],
        colors,
      });
      monaco.editor.setTheme(monacoTheme);
    });
    return () => cancelAnimationFrame(raf);
  }, [getMonacoColors, monacoTheme]);

  useImperativeHandle(ref, () => ({
    save: handleSave,
    appendQuestion: (template: string) => {
      const editor = editorRef.current;
      const model = editor?.getModel();
      if (!editor || !model) return;
      const baseValue = model.getValue();
      const needsGap = baseValue.trim().length > 0;
      const insertion = `${needsGap ? '\n\n' : ''}${template}`;
      const lastLine = model.getLineCount();
      const lastColumn = model.getLineMaxColumn(lastLine);
      editor.executeEdits('append-question', [
        {
          range: { startLineNumber: lastLine, startColumn: lastColumn, endLineNumber: lastLine, endColumn: lastColumn },
          text: insertion,
          forceMoveMarkers: true,
        },
      ]);
      const updated = model.getValue();
      latestValue.current = updated;
      setValue(updated);
      const newLastLine = model.getLineCount();
      editor.revealLineInCenter(newLastLine);
      editor.setPosition({ lineNumber: newLastLine, column: model.getLineMaxColumn(newLastLine) });
      editor.focus();
    },
  }), [handleSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSave]);

  const statusText = useMemo(() => {
    if (status === 'loading') return 'Loading markdown...';
    if (status === 'saving') return 'Saving changes...';
    if (status === 'error') return error || 'Error';
    return 'Editing';
  }, [status, error]);

  return (
    <div style={{ border: '1px solid var(--card-border)', borderRadius: '10px', overflow: 'hidden', background: 'var(--card-bg)' }}>
      <Suspense fallback={<div style={{ padding: '1rem' }}>Loading Monaco editor...</div>}>
        <MonacoEditor
          beforeMount={handleBeforeMount}
          theme={monacoTheme}
          height={height}
          language="markdown"
          value={value}
          onChange={handleChange}
          onMount={handleMount}
          options={{
            wordWrap: 'on',
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            renderWhitespace: 'selection',
            automaticLayout: true,
            fontSize: 14,
          }}
        />
      </Suspense>
      <div style={{ padding: '0.4rem 0.75rem', borderTop: '1px solid var(--card-border)', color: 'var(--text-secondary)', fontSize: 12 }}>
        {status === 'error' && error ? <span style={{ color: '#ef4444' }}>{error}</span> : statusText}
      </div>
    </div>
  );
}

export default forwardRef(QuizMarkdownEditorInner);
