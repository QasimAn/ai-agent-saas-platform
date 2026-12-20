"use client"

import { useState } from "react"
import { ArrowLeft, ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { clarificationQuestion } from "./CreateAgent"

type Props = {
    questionList: clarificationQuestion[]
     onComplete: any
}

export default function AIAgentQuestions({
    questionList,
    onComplete
}: Props) {
    const [currentIndex, setCurrentIndex] = useState(0)
    const [answers, setAnswers] = useState<Record<string, string>>({})
    const [customMode, setCustomMode] = useState<Record<string, boolean>>({})

    const currentQuestion = questionList[currentIndex]

    const currentAnswer = answers[currentQuestion.id] || ""

    const handleAnswer = (value: string) => {
        setAnswers((prev) => ({
            ...prev,
            [currentQuestion.id]: value,
        }))
    }

    const handleNext = () => {
        if (!currentAnswer.trim()) return

        if (currentIndex < questionList.length - 1) {
            setCurrentIndex((prev) => prev + 1)
        } else {
            onComplete(answers)
            console.log(answers)
        }
    }

    const handlePrevious = () => {
        if (currentIndex > 0) {
            setCurrentIndex((prev) => prev - 1)
        }
    }

    return (
        <div className="w-full max-w-xl mx-auto">
            {/* Progress */}
            <div className="mb-8">
                <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-sm text-muted-foreground">
                        Question {currentIndex + 1} of {questionList.length}
                    </span>

                    <span className="text-sm font-medium">
                        {Math.round(((currentIndex + 1) / questionList.length) * 100)}%
                    </span>
                </div>

                <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                        className="h-full bg-primary transition-all duration-300"
                        style={{
                            width: `${((currentIndex + 1) / questionList.length) * 100}%`
                        }}
                    />
                </div>
            </div>

            {/* Question */}
            <div className="min-h-[280px]">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                    Help me understand your request
                </p>

                <h2 className="text-xl font-semibold mb-6">
                    {currentQuestion.question}
                </h2>

                {/* Text Question */}
                {currentQuestion.type === "text" && (
                    <Input
                        autoFocus
                        value={currentAnswer}
                        placeholder={currentQuestion.customPlaceholder || "Type your answer..."}
                        onChange={(e) => handleAnswer(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && currentAnswer.trim()) {
                                handleNext()
                            }
                        }}
                        className="h-12"
                    />
                )}

                {/* Single Select Question */}
                {currentQuestion.type === "single_select" && (
                    <div className="space-y-2">
                        {currentQuestion.options.map((option) => {
                            const selected =
                                currentAnswer === option &&
                                !customMode[currentQuestion.id]

                            return (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => {
                                        setCustomMode((prev) => ({
                                            ...prev,
                                            [currentQuestion.id]: false
                                        }))
                                        handleAnswer(option)
                                    }}
                                    className={`w-full flex items-center justify-between p-4 rounded-lg border text-left transition-all ${
                                        selected
                                            ? "border-primary bg-primary/5"
                                            : "border-border hover:border-primary/50"
                                    }`}
                                >
                                    <span className="text-sm font-medium">
                                        {option}
                                    </span>

                                    {selected && (
                                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                            <Check className="h-3 w-3" />
                                        </div>
                                    )}
                                </button>
                            )
                        })}

                        {/* Custom Option */}
                        {currentQuestion.allowCustom && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCustomMode((prev) => ({
                                            ...prev,
                                            [currentQuestion.id]: true
                                        }))
                                        handleAnswer("")
                                    }}
                                    className={`w-full flex items-center justify-between p-4 rounded-lg border text-left transition-all ${
                                        customMode[currentQuestion.id]
                                            ? "border-primary bg-primary/5"
                                            : "border-border hover:border-primary/50"
                                    }`}
                                >
                                    <span className="text-sm font-medium">
                                        Other / Custom
                                    </span>

                                    {customMode[currentQuestion.id] && (
                                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                            <Check className="h-3 w-3" />
                                        </div>
                                    )}
                                </button>

                                {customMode[currentQuestion.id] && (
                                    <Input
                                        autoFocus
                                        value={currentAnswer}
                                        placeholder={
                                            currentQuestion.customPlaceholder ||
                                            "Enter custom answer"
                                        }
                                        onChange={(e) =>
                                            handleAnswer(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (
                                                e.key === "Enter" &&
                                                currentAnswer.trim()
                                            ) {
                                                handleNext()
                                            }
                                        }}
                                        className="h-12 mt-3"
                                    />
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between pt-6 border-t">
                <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={currentIndex === 0}
                    className="gap-2"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                </Button>

                <Button
                    type="button"
                    onClick={handleNext}
                    disabled={!currentAnswer.trim()}
                    className="gap-2"
                >
                    {currentIndex === questionList.length - 1 ? (
                        <>
                            Continue
                            <Check className="h-4 w-4" />
                        </>
                    ) : (
                        <>
                            Next
                            <ArrowRight className="h-4 w-4" />
                        </>
                    )}
                </Button>
            </div>
        </div>
    )
}