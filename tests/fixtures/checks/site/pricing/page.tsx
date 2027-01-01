export default function Page() {
  return (
    <article>
      <h1>Acme Robotics pricing</h1>
      <PieChart title="Where the revenue comes from (illustrative)" data={[{ name: "Robots", value: 70 }, { name: "Service", value: 30 }]} />
      <p>
        See the{" "}
        <a href="https://acme.example/pricing">price list</a> for details.
      </p>
    </article>
  );
}
