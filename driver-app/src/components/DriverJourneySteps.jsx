const steps = [
  ['Yola çıktım', 'On the way'], ['Konumdayım', 'At pickup'],
  ['Yolcu geldi', 'Passenger arrived'], ['Transfer tamamlandı', 'Transfer completed'],
];
export default function DriverJourneySteps({ status, language = 'tr' }) {
  const current = ({pending:-1,accepted:-1,on_the_way:0,arrived:1,passenger_called:1,passenger_on_board:2,trip_started:2,completed:3})[status] ?? -1;
  return <ol aria-label={language === 'tr' ? 'Transfer aşamaları' : 'Transfer stages'} style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:8,padding:0,listStyle:'none'}}>{steps.map((step,index)=><li key={index} aria-current={index === current ? 'step' : undefined} style={{padding:'10px 12px',border:'1px solid #52718a',borderRadius:10,background:index <= current ? '#124a43' : '#102436',color:'#fff'}}>{index <= current ? '✓' : index+1} · {step[language === 'tr' ? 0 : 1]}</li>)}</ol>;
}
