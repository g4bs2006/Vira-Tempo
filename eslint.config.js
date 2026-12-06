import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

// Monolito modular: um módulo só importa outro pelo index.ts dele.
const FRONTEIRA = {
  group: ['@/modules/*/*'],
  message: 'Importe outro módulo só pelo index.ts dele (@/modules/<modulo>).',
}

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'test-results', 'playwright-report'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': 'off',
      'no-restricted-imports': ['error', { patterns: [FRONTEIRA] }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXOpeningElement[name.name='select']",
          message: 'Nada de <select> nativo: use os componentes do shadcn.',
        },
        {
          selector:
            "JSXOpeningElement[name.name='input'] > JSXAttribute[name.name='type'][value.value=/^(date|time|number|datetime-local|month|week|range|color)$/]",
          message:
            'Nada de controle nativo de data, horário ou número: use os componentes do shadcn.',
        },
        {
          selector:
            "NewExpression[callee.name='Date'][arguments.length=1][arguments.0.type='Literal']",
          message: "Nunca new Date('AAAA-MM-DD'): use as funções de src/shared/lib/datas.ts.",
        },
      ],
    },
  },
  {
    files: ['src/modules/*/!(presentation)/**/*.{ts,tsx}', 'src/modules/*/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            FRONTEIRA,
            {
              group: [
                'react',
                'react-dom',
                'motion',
                'motion/*',
                '@/shared/design-system',
                '@/shared/design-system/*',
              ],
              message: 'Domínio e aplicação não conhecem a interface.',
            },
          ],
        },
      ],
    },
  },
)
