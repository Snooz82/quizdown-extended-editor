import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Quiz from './components/Quiz/Quiz';
import QuizMarkdownEditor, { QuizMarkdownEditorHandle } from './components/Quiz/QuizMarkdownEditor';

type ThemeMode = 'light' | 'dark';
const QUESTION_TEMPLATE = `### New Question Stem

Scenario description goes here.

> LO-?.?. Name of the learning objective for this question.

- [ ] Option A
  > Rational for option A
- [ ] Option B
  > Rational for option B
- [ ] Option C
  \`\`\`robot
  *** Test Cases ***
  Test B
    Log Many    \${user_names}
  \`\`\`
    > This is a multi-line rational why this option is wrong
    >
    > It logs: \`['Alice', 'Bob', 'Charlie']\`
- [x] Correct option
  > This is why this option is correct
`;

function App() {
    const [reloadKey, setReloadKey] = useState(0);
    const [theme, setTheme] = useState<ThemeMode>('light');
    const [files, setFiles] = useState<string[]>([]);
    const [activeFile, setActiveFile] = useState<string>('Example.md');
    const [listError, setListError] = useState<string | null>(null);
    const editorRef = useRef<QuizMarkdownEditorHandle | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [split, setSplit] = useState(55);
    const draggingRef = useRef(false);

    useEffect(() => {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setTheme(prefersDark ? 'dark' : 'light');
    }, []);

    const loadFiles = useCallback(() => {
        fetch('/__quiz-editor/list')
            .then((res) => {
                if (!res.ok) throw new Error(`List failed: ${res.status}`);
                return res.json();
            })
            .then((data) => {
                const arr = Array.isArray(data.files) ? data.files : [];
                setFiles(arr);
                setListError(null);
                if (arr.length && !arr.includes(activeFile)) {
                    setActiveFile(arr[0]);
                }
            })
            .catch((err) => setListError(err?.message || 'Unable to list files'));
    }, [activeFile]);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        document.documentElement.style.colorScheme = theme === 'dark' ? 'dark' : 'light';
    }, [theme]);

    useEffect(() => {
        loadFiles();
    }, [loadFiles]);

    const handleSaved = useCallback(() => {
        setReloadKey((prev) => prev + 1);
    }, []);

    const handleSaveClick = useCallback(() => {
        editorRef.current?.save();
    }, []);

    const handleCreate = useCallback(() => {
        const name = prompt('Enter new file path (relative to quizzes/, e.g. folder/new.md):', 'New-quiz.md');
        if (!name) return;
        const safe = name.trim().replace(/^\/+/, '');
        if (!safe) return;
        fetch(`/__quiz-editor/quizzes/${safe}`, {
            method: 'PUT',
            headers: { 'content-type': 'text/plain; charset=utf-8' },
            body: '',
        })
            .then((res) => {
                if (!res.ok) throw new Error(`Create failed: ${res.status}`);
                setActiveFile(safe);
                loadFiles();
            })
            .catch((err) => alert(err?.message || 'Create failed'));
    }, [loadFiles]);

    const toggleTheme = useCallback(() => {
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    }, []);

    const themeLabel = useMemo(() => (theme === 'light' ? 'Switch to Dark' : 'Switch to Light'), [theme]);

    const updateSplit = useCallback((clientX: number) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const relative = ((clientX - rect.left) / rect.width) * 100;
        const clamped = Math.min(80, Math.max(20, relative));
        setSplit(clamped);
    }, []);

    const handleDrag = useCallback((event: MouseEvent) => {
        if (!draggingRef.current) return;
        updateSplit(event.clientX);
    }, [updateSplit]);

    const stopDragging = useCallback(() => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        window.removeEventListener('mousemove', handleDrag);
        window.removeEventListener('mouseup', stopDragging);
    }, [handleDrag]);

    const startDragging = useCallback((event: React.MouseEvent) => {
        draggingRef.current = true;
        updateSplit(event.clientX);
        window.addEventListener('mousemove', handleDrag);
        window.addEventListener('mouseup', stopDragging);
    }, [handleDrag, stopDragging, updateSplit]);

    useEffect(() => () => stopDragging(), [stopDragging]);

    const handleAddQuestion = useCallback(() => {
        editorRef.current?.appendQuestion(QUESTION_TEMPLATE);
    }, []);

    return (
        <div className="container">
            <div style={{ marginBottom: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                    <h1>Quizdown Editor</h1>
                    <p className="status" style={{ margin: 0 }}>
                        Edits go to <code>public/quizzes/&lt;file&gt;</code>. Use Save (or ⌘/Ctrl+S) to persist and refresh the preview.
                    </p>
                    {listError ? (
                        <p className="status" style={{ color: '#c46b6b' }}>File list error: {listError}</p>
                    ) : null}
                </div>
                <div className="button-row">
                    <button className="secondary" onClick={toggleTheme}>{themeLabel}</button>
                </div>
            </div>

            <div ref={containerRef} style={{ display: 'flex', alignItems: 'stretch', width: '100%', minHeight: '760px' }}>
                <div className="card" style={{ flex: `0 0 ${split}%`, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <div className="card-header">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <label className="status" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                File:
                                <select
                                    value={activeFile}
                                    onChange={(e) => setActiveFile(e.target.value)}
                                    style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--card-border)', background: 'var(--card-bg)', color: 'var(--text-primary)' }}
                                >
                                    {files.map((f) => (
                                        <option key={f} value={f}>{f}</option>
                                    ))}
                                </select>
                            </label>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button onClick={handleCreate}>New file</button>
                                <button onClick={handleAddQuestion}>Add Question</button>
                                <button onClick={handleSaveClick}>Save</button>
                            </div>
                        </div>
                    </div>
                    <div className="card-body" style={{ flex: 1 }}>
                        <QuizMarkdownEditor ref={editorRef} fileName={activeFile} onSaved={handleSaved} height="700px" theme={theme} />
                    </div>
                </div>

                <div
                    onMouseDown={startDragging}
                    style={{ width: 10, cursor: 'col-resize', display: 'flex', alignItems: 'stretch', justifyContent: 'center' }}
                    aria-label="Resize editor and preview panes"
                >
                    <div style={{ width: 2, background: 'var(--card-border)', margin: '0 6px', borderRadius: 4 }} />
                </div>

                <div className="card" style={{ flex: `0 0 ${100 - split}%`, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                    <div className="card-header">
                        <div>
                            <strong>Live Preview</strong>
                            <div className="status">Quizdown render of the same file</div>
                        </div>
                    </div>
                    <div className="card-body quiz-shell" style={{ flex: 1 }}>
                        <Quiz name="Example" src={`/quizzes/${activeFile}`} reloadKey={reloadKey} theme={theme} />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
