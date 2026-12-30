/*
**	Command & Conquer(tm)
**	Copyright 2025 Electronic Arts Inc.
**
**	This program is free software: you can redistribute it and/or modify
**	it under the terms of the GNU General Public License as published by
**	the Free Software Foundation, either version 3 of the License, or
**	(at your option) any later version.
**
**	This program is distributed in the hope that it will be useful,
**	but WITHOUT ANY WARRANTY; without even the implied warranty of
**	MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
**	GNU General Public License for more details.
**
**	You should have received a copy of the GNU General Public License
**	along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

// Translated to TypeScript and changed: RADIO.CPP and its header.

import {
  G, MissionClass, RADIO_HELLO, RADIO_NEGATIVE, RADIO_OVER_OUT, RADIO_ROGER, RADIO_STATIC, type Ref, type TechnoClass,
} from './all.ts'

/** The global LParam, as the parameter of a message whose sender names none. The answer to one message can stay there until the next. */
const LParam: Ref<number> = {
  get Value() {
    return G.LParam
  },
  set Value(value) {
    G.LParam = value
  },
}

/**
 * Keeps the radio contact alive and brings messages to the receiving radio. Radio contact is primarily used when one object is in "command"
 * of another.
 */
export class RadioClass extends MissionClass {
  /** The last message received, a RadioMessageType of 1 byte. */
  LastMessage: number = 0
  /** The object that radio communication has been established with. It is required that the receiving radio is also tuned to this one. */
  Radio: RadioClass | null = null

  /** The messages in words. */
  static readonly Messages: readonly string[] = [
    'hisssss',
    'Roger.',
    'Come in.',
    'Over and out.',
    'Requesting transport.',
    'Attach to transport.',
    "I've got a delivery for you.",
    "I'm performing load/unload maneuver. Be careful.",
    "I'm clear.",
    'You are clear to unload. Driving away now.',
    'Am unable to comply.',
    "I'm starting construction now... act busy.",
    "I've finished construction. You are free.",
    'We bumped, redraw yourself please.',
    "I'm trying to load up now.",
    'May I become a passenger?',
    'Are you ready to receive shipment?',
    'Are you trying to become a passenger?',
    'Move to location X.',
    'Do you need to move?',
    'All right already. Now what?',
    "I'm a passenger now.",
    'Backup into refinery now.',
    'Run away!',
    'Tether established.',
    'Tether broken.',
    'Repair one step.',
    'Are you prepared to fight?',
    'Attack this target please.',
    'Reload one step.',
    'Take this kick! You... You...',
    'Take this punch! You... You...',
    'Fancy a little fisticuffs, eh?',
  ]

  Construct_Radio(): void {
    this.Construct_Mission()
    this.Radio = null
    this.LastMessage = RADIO_STATIC
  }

  Destruct_Radio(): void {
    this.Destruct_Mission()
  }

  In_Radio_Contact(): boolean {
    return this.Radio !== null
  }

  Radio_Off(): void {
    this.Radio = null
  }

  Contact_With_Whom(): TechnoClass | null {
    return this.Radio as TechnoClass | null
  }

  /** Returns the answer to a message that another object sent. */
  override Receive_Message(from: RadioClass | null, message: number, param: Ref<number>): number {
    /*
    **	Keep a record of the last message received by this radio.
    */
    this.LastMessage = message

    /*
    **	When this message is received, it means that the other object
    **	has already turned its radio off. Turn this radio off as well.
    **	This only applies if the message is coming from the object that
    **	has an established conversation with this object.
    */
    if (from === this.Radio && message === RADIO_OVER_OUT) {
      super.Receive_Message(from, message, param)
      this.Radio_Off()
      return RADIO_ROGER
    }

    /*
    **	The "hello" message is an attempt to establish contact. If this radio
    **	is already in an established conversation with another object, then
    **	return with "negative". If all is well, return with "roger".
    */
    if (message === RADIO_HELLO && this.Strength !== 0) {
      if (this.Radio === from || this.Radio === null) {
        this.Radio = from
        return RADIO_ROGER
      }
      return RADIO_NEGATIVE
    }

    return super.Receive_Message(from, message, param)
  }

  /** Sends a message to `to`, or to the object that this one is in contact with, and returns the answer. */
  Transmit_Message_Radiomessagetype_Long_Radio(message: number, param: Ref<number> = LParam, to: RadioClass | null = null): number {
    if (to === null) {
      to = this.Contact_With_Whom()
    }

    /*
    **	If there is no target for the radio message, then always return static.
    */
    if (to === null) return RADIO_STATIC

    /*
    **	Handle some special case processing that occurs when certain messages
    **	are transmitted.
    */
    if (to === this.Radio && message === RADIO_OVER_OUT) {
      this.Radio = null
    }

    /*
    **	If this object is not in radio contact but the message
    **	indicates that radio contact should be established, then
    **	try to do so. If the other party agrees then contact
    **	is established.
    */
    if (message === RADIO_HELLO) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
      if (to.Receive_Message(this, message, param) === RADIO_ROGER) {
        this.Radio = to
        return RADIO_ROGER
      }
      return RADIO_NEGATIVE
    }

    return to.Receive_Message(this, message, param)
  }

  Transmit_Message_Radiomessagetype_Radio(message: number, to: RadioClass | null): number {
    return this.Transmit_Message_Radiomessagetype_Long_Radio(message, LParam, to)
  }

  /** An object that leaves the map always breaks radio contact. */
  override Limbo(): boolean {
    if (!this.IsInLimbo) {
      this.Transmit_Message_Radiomessagetype_Long_Radio(RADIO_OVER_OUT)
    }
    return super.Limbo()
  }
}
