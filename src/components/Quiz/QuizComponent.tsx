import React, { useEffect, useMemo, useState } from 'react';
import Quizdown from 'quizdown-extended/dist/quizdown.es.js';
import lightTheme from '@shikijs/themes/github-light';
import darkTheme from '@shikijs/themes/github-dark';
import python from '@shikijs/langs/python';
import javascript from '@shikijs/langs/javascript';
import typescript from '@shikijs/langs/typescript';
import json from '@shikijs/langs/json';
import jsonc from '@shikijs/langs/jsonc';
import html from '@shikijs/langs/html';
import css from '@shikijs/langs/css';
import scss from '@shikijs/langs/scss';
import less from '@shikijs/langs/less';
import bash from '@shikijs/langs/bash';
import shellscript from '@shikijs/langs/shellscript';
import powershell from '@shikijs/langs/powershell';
import dockerfile from '@shikijs/langs/dockerfile';
import makefile from '@shikijs/langs/makefile';
import markdown from '@shikijs/langs/markdown';
import yaml from '@shikijs/langs/yaml';
import toml from '@shikijs/langs/toml';
import sql from '@shikijs/langs/sql';
import graphql from '@shikijs/langs/graphql';
import xml from '@shikijs/langs/xml';
import ini from '@shikijs/langs/ini';
import properties from '@shikijs/langs/properties';
import pug from '@shikijs/langs/pug';
import handlebars from '@shikijs/langs/handlebars';
import vue from '@shikijs/langs/vue';
import go from '@shikijs/langs/go';
import rust from '@shikijs/langs/rust';
import java from '@shikijs/langs/java';
import kotlin from '@shikijs/langs/kotlin';
import swift from '@shikijs/langs/swift';
import c from '@shikijs/langs/c';
import cpp from '@shikijs/langs/cpp';
import csharp from '@shikijs/langs/csharp';
import objc from '@shikijs/langs/objective-c';
import php from '@shikijs/langs/php';
import ruby from '@shikijs/langs/ruby';
import perl from '@shikijs/langs/perl';
import lua from '@shikijs/langs/lua';
import dart from '@shikijs/langs/dart';
import scala from '@shikijs/langs/scala';
import groovy from '@shikijs/langs/groovy';
import r from '@shikijs/langs/r';
import fsharp from '@shikijs/langs/fsharp';
import diff from '@shikijs/langs/diff';
import robot from './robotframework-tmLanguage.json';
import useQuizStore from './QuizStore';
import './Quiz.css';

interface QuizProps {
  name: string;
  question?: string;
  src?: string;
  reloadKey?: string | number;
  theme?: 'light' | 'dark';
}

export default function Quiz({ name, question, src, reloadKey, theme }: QuizProps) {
  const addQuizResult = useQuizStore((state) => state.addQuizResult);
  const [content, setContent] = useState<string | null>(question || null);

  const quizUrl = useMemo(() => {
    if (!src) return null;
    return src.startsWith('http') ? src : `${src}`;
  }, [src]);

  const generateQuizId = (idName: string) => {
    let page = typeof window !== 'undefined' ? window.location.pathname : '';
    let safe = page.replace('/', '_').replace(/\W+/g, '_');
    return `${safe}_${idName.replace(/\W+/g, '_')}`.toLowerCase();
  };

  const genQuizId = () => {
    if (typeof window !== 'undefined') {
      return generateQuizId(name);
    }
    return 'quiz-id';
  };

  useEffect(() => {
    if (!quizUrl) return;

    fetch(quizUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch quiz: ${res.status}`);
        return res.text();
      })
      .then((text) => setContent(text))
      .catch((err) => console.error('Error loading quiz:', err));
  }, [quizUrl, reloadKey, name]);

  useEffect(() => {
    if (typeof document === 'undefined' || !content) return;

    document.documentElement.style.setProperty('--quizdownPrimaryColor', 'var(--quizdown-color-primary)');
    document.documentElement.style.setProperty('--quizdownSecondaryColor', 'var(--quizdown-color-secondary)');
    document.documentElement.style.setProperty('--quizdownTextColor', 'var(--quizdown-color-text)');
    document.documentElement.style.setProperty('--quizdownButtonColor', 'var(--quizdown-color-button)');
    document.documentElement.style.setProperty('--quizdownColorShadow', 'var(--quizdown-color-shadow)');
    document.documentElement.style.setProperty('--quizdownBackgroundColor', 'var(--quizdown-color-background)');
    document.documentElement.style.setProperty('--quizdownColorHint', 'var(--quizdown-color-hint)');
    document.documentElement.style.setProperty('--quizdownColorHintBg', 'var(--quizdown-color-hint-bg)');
    document.documentElement.style.setProperty('--quizdownColorPass', 'var(--quizdown-color-pass)');
    document.documentElement.style.setProperty('--quizdownColorPassBg', 'var(--quizdown-color-pass-bg)');
    document.documentElement.style.setProperty('--quizdownColorFail', 'var(--quizdown-color-fail)');
    document.documentElement.style.setProperty('--quizdownColorFailBg', 'var(--quizdown-color-fail-bg)');
    document.documentElement.style.setProperty('--quizdownColorCodeBg', 'var(--quizdown-color-code-bg)');

    const node = document.querySelector('#' + genQuizId());
    if (!node) {
      console.error(`[Quiz:${name}] Could not find #${genQuizId()}`);
      return;
    }

    const quizdown = new Quizdown();
    const config = {
      startOnLoad: true,
      shuffleAnswers: true,
      shuffleQuestions: true,
      nQuestions: undefined,
      primaryColor: 'var(--quizdownPrimaryColor)',
      secondaryColor: 'var(--quizdownSecondaryColor)',
      textColor: 'var(--quizdownTextColor)',
      buttonColor: 'var(--quizdownButtonColor)',
      shadowColor: 'var(--quizdownColorShadow)',
      backgroundColor: 'var(--quizdownBackgroundColor)',
      hintSymbolColor: 'var(--quizdownColorHint)',
      hintBgColor: 'var(--quizdownColorHintBg)',
      passSymbolColor: 'var(--quizdownColorPass)',
      passBgColor: 'var(--quizdownColorPassBg)',
      failSymbolColor: 'var(--quizdownColorFail)',
      failBgColor: 'var(--quizdownColorFailBg)',
      codeBgColor: 'var(--quizdownColorCodeBg)',
      locale: 'en',
      enableRetry: true,
      fontFamilyHeading: 'Inter, system-ui, sans-serif',
      customStyles: `
        .quizdown-content {
          font-size: 16px;
          line-height: 1.6;
          background: transparent;
          color: var(--quizdownTextColor);
        }
        .quizdown-answer {
          background: var(--quizdownColorBackground);
          border: 1px solid var(--card-border);
          color: var(--quizdownTextColor);
          border-radius: 10px;
          box-shadow: none;
        }
        .quizdown-answer.correct {
          background: var(--quizdownColorPassBg);
          border-color: var(--quizdownColorPass);
        }
        .quizdown-answer.incorrect {
          background: var(--quizdownColorFailBg);
          border-color: var(--quizdownColorFail);
        }
        .quizdown-submit, .quizdown-next, .quizdown-previous {
          background: var(--quizdownPrimaryColor);
          border: 1px solid var(--card-border);
          color: var(--quizdownTextColor);
        }
        .quizdown-submit:hover, .quizdown-next:hover, .quizdown-previous:hover {
          background: var(--quizdownSecondaryColor);
        }
      `,
    };

    node.innerHTML = '';
    quizdown.createApp(content, node, config);

    quizdown.getShikiInstance().then(async (instance) => {
      const languages = [
        python,
        robot,
        javascript,
        typescript,
        json,
        jsonc,
        html,
        css,
        scss,
        less,
        bash,
        shellscript,
        powershell,
        dockerfile,
        makefile,
        markdown,
        yaml,
        toml,
        sql,
        graphql,
        xml,
        ini,
        properties,
        pug,
        handlebars,
        vue,
        go,
        rust,
        java,
        kotlin,
        swift,
        c,
        cpp,
        csharp,
        objc,
        php,
        ruby,
        perl,
        lua,
        dart,
        scala,
        groovy,
        r,
        fsharp,
        diff,
      ];

      await Promise.all(languages.map((lang) => quizdown.registerShikiLanguage(lang)));
      await quizdown.registerShikiTheme('light', 'light', lightTheme);
      await quizdown.registerShikiTheme('dark', 'dark', darkTheme);

      const themeName = theme === 'dark' ? 'dark' : 'light';
      if (typeof instance.setTheme === 'function') {
        instance.setTheme(themeName);
      } else if (typeof (instance as any).setDefaultTheme === 'function') {
        (instance as any).setDefaultTheme(themeName);
      }

    });
  }, [content, name, theme]);

  return (
    <span id="quizContainer">
      <span id={genQuizId()} className="quizdown"></span>
    </span>
  );
}
