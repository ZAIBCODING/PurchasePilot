"use client";

import { useState } from "react";

export default function Home() {
  const [laptops, setLaptops] = useState([]);
  const [questions, setQuestions] = useState([]);

  async function fetchLaptops() {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/laptops");
      const data = await response.json();
      console.log(data);
      setLaptops(data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  }

  async function fetchLaptopQuestions() {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/questions/laptops",
      );
      const data = await response.json();
      console.log(data);
      setQuestions(data);
    } catch (error) {
      console.error("Error fetching questions:", error);
    }
  }

  return (
    <div>
      <header>
        <p className="text-4xl font-bold text-red-500">GearPilot</p>
        <button
          onClick={fetchLaptopQuestions}
          className="relative flex h-[50px] w-40 items-center justify-center overflow-hidden bg-gray-800 text-white shadow-2xl transition-all before:absolute before:h-0 before:w-0 before:rounded-full before:bg-orange-600 before:duration-500 before:ease-out hover:shadow-orange-600 hover:before:h-56 hover:before:w-56"
        >
          <span className="relative z-10">Find Laptop</span>
        </button>
      </header>
      <main>
        <button
          onClick={fetchLaptops}
          className="text-black bg-brand box-border border border-transparent hover:bg-brand-strong focus:ring-4 focus:ring-brand-medium shadow-xs font-medium leading-5 rounded-base text-sm px-4 py-2.5 focus:outline-none"
        >
          Get Laptops
        </button>

        {laptops.map((laptop) => (
          <div key={laptop.id}>
            <h2>
              {laptop.brand} {laptop.model}
            </h2>
            <p>
              Price: ${laptop.price} {laptop.currency}
            </p>
            <p>RAM: {laptop.ram}</p>
            <p>Storage: {laptop.storage}</p>
          </div>
        ))}

        {questions.map((question) => (
          <div key={question.id}>
            <p>{question.question}</p>
          </div>
        ))}
      </main>
    </div>
  );
}
