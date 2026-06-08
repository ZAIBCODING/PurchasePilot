"use client";

import { useState } from "react";
import Question from "./Questions";

export default function Home() {
  const [questions, setQuestions] = useState([]);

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

  async function fetchKeyboardQuestions() {
    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/questions/keyboards",
      );
      const data = await response.json();
      console.log(data);
      setQuestions(data);
    } catch (error) {
      console.error("Error fetching questions:", error);
    }
  }

  async function fetchMouseQuestions() {
    try {
      const response = await fetch("http://127.0.0.1:8000/api/questions/mice");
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
        <button
          onClick={fetchKeyboardQuestions}
          className="relative flex h-[50px] w-40 items-center justify-center overflow-hidden bg-gray-800 text-white shadow-2xl transition-all before:absolute before:h-0 before:w-0 before:rounded-full before:bg-orange-600 before:duration-500 before:ease-out hover:shadow-orange-600 hover:before:h-56 hover:before:w-56"
        >
          <span className="relative z-10">Find Keyboard</span>
        </button>
        <button
          onClick={fetchMouseQuestions}
          className="relative flex h-[50px] w-40 items-center justify-center overflow-hidden bg-gray-800 text-white shadow-2xl transition-all before:absolute before:h-0 before:w-0 before:rounded-full before:bg-orange-600 before:duration-500 before:ease-out hover:shadow-orange-600 hover:before:h-56 hover:before:w-56"
        >
          <span className="relative z-10">Find Mouse</span>
        </button>
      </header>

      <Question questions={questions}></Question>
    </div>
  );
}
