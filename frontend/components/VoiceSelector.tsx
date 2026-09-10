'use client';

import React from 'react';
import { voiceCategories, voiceOptions } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { VoiceSelectorProps } from '@/types';

const VoiceSelector = ({ value, onChange, disabled, className }: VoiceSelectorProps) => {
    const renderVoiceCard = (voiceId: string) => {
        const voice = voiceOptions[voiceId as keyof typeof voiceOptions];
        const isSelected = value === voiceId;

        return (
            <Label
                key={voiceId}
                className={cn(
                    'voice-selector-option relative group flex flex-col justify-start p-4 rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden',
                    isSelected
                        ? 'voice-selector-option-selected border-[#663820] bg-[#fff6e5]/60 shadow-md ring-1 ring-[#663820]'
                        : 'voice-selector-option-default border-gray-200 bg-white hover:border-[#8B7355]/40 hover:bg-[#f8f4e9]/30',
                    disabled && 'voice-selector-option-disabled'
                )}
            >
                <RadioGroupItem value={voiceId} id={voiceId} className="sr-only" />

                <div className="flex flex-col justify-between h-full w-full gap-2">
                    {/* Name + Radio Dot */}
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2.5">
                            <div className={cn(
                                "w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                                isSelected ? "border-[#663820] bg-[#663820]" : "border-gray-300"
                            )}>
                                {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                            <span className="font-bold text-[#212a3b] text-base">{voice.name}</span>
                        </div>
                        <p className="text-xs text-[#666] leading-relaxed mt-1">
                            {voice.description}
                        </p>
                    </div>
                </div>
            </Label>
        );
    };

    return (
        <div className={cn('space-y-6', className)}>
            <RadioGroup
                value={value}
                onValueChange={onChange}
                disabled={disabled}
                className="space-y-6"
            >
                {/* Male Voices */}
                <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-[#663820] uppercase tracking-wider">Male Voices</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {voiceCategories.male.map((voiceId) => renderVoiceCard(voiceId))}
                    </div>
                </div>

                {/* Female Voices */}
                <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-[#663820] uppercase tracking-wider">Female Voices</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {voiceCategories.female.map((voiceId) => renderVoiceCard(voiceId))}
                    </div>
                </div>
            </RadioGroup>
        </div>
    );
};

export default VoiceSelector;
