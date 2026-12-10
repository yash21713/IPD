export const payees = Object.freeze({
  ramesh: { kind: 'transfer', en: 'Ramesh', hi: 'रमेश', mr: 'रमेश', aliases: ['ramesh', 'रमेश'] },
  sunita: { kind: 'transfer', en: 'Sunita', hi: 'सुनीता', mr: 'सुनीता', aliases: ['sunita', 'सुनीता', 'सुनिता'] },
  electricity: { kind: 'bill', en: 'Electricity', hi: 'बिजली', mr: 'वीज', aliases: ['electricity', 'बिजली', 'वीज'] },
  water: { kind: 'bill', en: 'Water', hi: 'पानी', mr: 'पाणी', aliases: ['water', 'पानी', 'पाणी'] },
});

export function payeeName(id, language) {
  const destination = payees[id];
  return destination?.[language] ?? destination?.en ?? '—';
}
