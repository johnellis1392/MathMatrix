import { EquationTemplate } from '../types/math';
import { v4 as uuidv4 } from 'uuid';

export const INITIAL_EQUATIONS: EquationTemplate[] = [
  {
    id: 'quadratic-formula',
    name: 'Quadratic Formula',
    topic: 'Algebra',
    difficulty: 'Intermediate',
    type: 'Formula',
    structure: {
      id: uuidv4(),
      type: 'root',
      children: [
        { id: uuidv4(), type: 'text', value: 'x' },
        { id: uuidv4(), type: 'equals' },
        {
          id: uuidv4(),
          type: 'fraction',
          children: [
            {
              id: uuidv4(),
              type: 'root',
              children: [
                { id: uuidv4(), type: 'text', value: '-b' },
                { id: uuidv4(), type: 'text', value: '\\pm' },
                {
                  id: uuidv4(),
                  type: 'sqrt',
                  children: [
                    {
                      id: uuidv4(),
                      type: 'root',
                      children: [
                        {
                          id: uuidv4(),
                          type: 'power',
                          children: [
                            { id: uuidv4(), type: 'text', value: 'b' },
                            { id: uuidv4(), type: 'text', value: '2' },
                          ]
                        },
                        { id: uuidv4(), type: 'text', value: '-4ac' },
                      ]
                    }
                  ]
                }
              ]
            },
            { id: uuidv4(), type: 'text', value: '2a' }
          ]
        }
      ]
    }
  },
  {
    id: 'pythagorean-theorem',
    name: 'Pythagorean Theorem',
    topic: 'Geometry',
    difficulty: 'Beginner',
    type: 'Identity',
    structure: {
      id: uuidv4(),
      type: 'root',
      children: [
        {
          id: uuidv4(),
          type: 'power',
          children: [
            { id: uuidv4(), type: 'text', value: 'a' },
            { id: uuidv4(), type: 'text', value: '2' },
          ]
        },
        { id: uuidv4(), type: 'text', value: '+' },
        {
          id: uuidv4(),
          type: 'power',
          children: [
            { id: uuidv4(), type: 'text', value: 'b' },
            { id: uuidv4(), type: 'text', value: '2' },
          ]
        },
        { id: uuidv4(), type: 'equals' },
        {
          id: uuidv4(),
          type: 'power',
          children: [
            { id: uuidv4(), type: 'text', value: 'c' },
            { id: uuidv4(), type: 'text', value: '2' },
          ]
        }
      ]
    }
  },
  {
    id: 'euler-identity',
    name: "Euler's Identity",
    topic: 'Complex Analysis',
    difficulty: 'Advanced',
    type: 'Identity',
    structure: {
      id: uuidv4(),
      type: 'root',
      children: [
        {
          id: uuidv4(),
          type: 'power',
          children: [
            { id: uuidv4(), type: 'text', value: 'e' },
            { id: uuidv4(), type: 'text', value: 'i\\pi' },
          ]
        },
        { id: uuidv4(), type: 'text', value: '+' },
        { id: uuidv4(), type: 'text', value: '1' },
        { id: uuidv4(), type: 'equals' },
        { id: uuidv4(), type: 'text', value: '0' },
      ]
    }
  }
];
