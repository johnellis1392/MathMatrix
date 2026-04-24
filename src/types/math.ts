export type NodeType =
  | 'root'
  | 'text'
  | 'placeholder'
  | 'fraction'
  | 'power'
  | 'subscript'
  | 'sqrt'
  | 'sum'
  | 'integral'
  | 'derivative'
  | 'limit'
  | 'parens'
  | 'equals'
  | 'inequality';

export interface MathNode {
  id: string;
  type: NodeType;
  value?: string;
  children?: MathNode[];
}

export interface EquationTemplate {
  id: string;
  name: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  type: 'Equation' | 'Inequality' | 'Identity' | 'Formula';
  structure: MathNode;
}
