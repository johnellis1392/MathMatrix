import { MathNode } from '../types/math';

export const nodeToLatex = (node: MathNode): string => {
  switch (node.type) {
    case 'root':
      return node.children?.map(nodeToLatex).join(' ') || '';
    case 'text':
      return node.value || '';
    case 'placeholder':
      return `\\color{gray}{\\square}`;
    case 'fraction':
      return `\\frac{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}{${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}}`;
    case 'power':
      return `{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}^{${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}}`;
    case 'subscript':
      return `{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}_{${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}}`;
    case 'sqrt':
      return `\\sqrt{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}`;
    case 'sum':
      return `\\sum_{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}^{${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}} ${nodeToLatex(node.children?.[2] || { id: '0', type: 'placeholder' })}`;
    case 'integral':
      return `\\int_{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}}^{${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}} ${nodeToLatex(node.children?.[2] || { id: '0', type: 'placeholder' })} \\, dx`;
    case 'derivative':
      return `\\frac{d}{d${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })}} ${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}`;
    case 'limit':
      return `\\lim_{${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })} \\to ${nodeToLatex(node.children?.[1] || { id: '0', type: 'placeholder' })}} ${nodeToLatex(node.children?.[2] || { id: '0', type: 'placeholder' })}`;
    case 'parens':
      return `\\left( ${nodeToLatex(node.children?.[0] || { id: '0', type: 'placeholder' })} \\right)`;
    case 'equals':
      return '=';
    case 'inequality':
      return node.value || '=';
    default:
      return '';
  }
};
