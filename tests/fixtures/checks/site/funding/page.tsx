const rounds = [
  { name: "2023", value: 30 },
  { name: "2024", value: 35 },
  { name: "2025", value: 70 },
];

export default function Page() {
  return (
    <article>
      <h1>Acme Robotics funding</h1>
      <BarChart title="Acme rounds, $M" caption="Each round roughly doubled the last." source="Acme press releases" data={rounds} />
      <p>
        Acme raised $70 million in 2025, according to
        <a href="https://acme.example/press/series-c">its press release</a>. The round was led by Example Capital.
      </p>
    </article>
  );
}
